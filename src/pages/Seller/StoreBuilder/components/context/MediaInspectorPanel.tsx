import React, { useEffect, useMemo, useRef, useState } from "react";
import { CustomPageSection, MediaFolderCategory, MediaGalleryItem, SellerStoreConfig } from "../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../domains/product/product.types";
import { Image as ImageIcon, Loader2, Search, Upload } from "lucide-react";
import { MediaCard } from "./MediaCard";
import { MediaSelectedInspector } from "./MediaSelectedInspector";
import { buildMediaUsageIndex, findMediaUsageInSections, isSystemOrCatalogMedia, validateMediaFile } from "../../utils/studioMediaValidation";

export { findMediaUsageInSections };

interface MediaInspectorPanelProps {
  mediaGallery: MediaGalleryItem[];
  sections?: CustomPageSection[];
  products?: Product[];
  storeConfig?: SellerStoreConfig | null;
  onSelectMediaUrl?: (url: string) => void;
  onReplaceMediaUrl?: (oldUrl: string, newUrl: string) => Promise<number>;
  onUploadMedia?: (file: File, options?: { folder?: MediaFolderCategory; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
  onDeleteMedia?: (id: string) => Promise<void>;
  isUploading?: boolean;
  uploadProgress?: number;
  uploadError?: string | null;
  onSaveConfig?: (updatedConfig: Partial<SellerStoreConfig>) => Promise<void>;
}

const FOLDER_TABS: Array<{ id: "all" | MediaFolderCategory; label: string }> = [
  { id: "all", label: "Tous" }, { id: "images", label: "Images" }, { id: "logos", label: "Logos" },
  { id: "banners", label: "Bannières" }, { id: "collections", label: "Collections" }, { id: "videos", label: "Vidéos" },
];

export const MediaInspectorPanel: React.FC<MediaInspectorPanelProps> = ({
  mediaGallery, sections = [], products = [], storeConfig, onSelectMediaUrl, onReplaceMediaUrl,
  onUploadMedia, onDeleteMedia, isUploading: externalUploading = false,
  uploadProgress = 0, uploadError: externalUploadError = null, onSaveConfig,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState<"all" | MediaFolderCategory>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video">("all");
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [localOverrides, setLocalOverrides] = useState<Record<string, { name?: string; folder?: MediaFolderCategory; dims?: string }>>({});
  const [localUploading, setLocalUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [localUploadError, setLocalUploadError] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(40);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);

  const isUploading = localUploading || externalUploading;
  const displayedError = localUploadError || externalUploadError;

  const enrichedGallery = useMemo<MediaGalleryItem[]>(() => mediaGallery.map((m) => ({
    ...m,
    name: localOverrides[m.id]?.name ?? m.name,
    folder: localOverrides[m.id]?.folder ?? m.folder ?? (m.type === "video" ? "videos" : "images"),
  })), [mediaGallery, localOverrides]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return enrichedGallery.filter((item) => {
      const matchesSearch = (item.name || item.url).toLowerCase().includes(q);
      const matchesFolder = folderFilter === "all" || (item.folder || "images") === folderFilter;
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      return matchesSearch && matchesFolder && matchesType;
    });
  }, [enrichedGallery, searchQuery, folderFilter, typeFilter]);

  const usageIndex = useMemo(() => buildMediaUsageIndex(sections, storeConfig, products), [sections, storeConfig, products]);
  const selectedMedia = enrichedGallery.find((m) => m.id === selectedMediaId) || null;
  const selectedUsages = selectedMedia ? (usageIndex.get((selectedMedia.url || "").trim()) || []) : [];

  const handleCopy = (url: string) => {
    if (navigator.clipboard) void navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedUrl(null), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadMedia) return;
    setLocalUploadError(null);
    setLocalUploading(true);
    try {
      const descriptor = await validateMediaFile(file, { allowVideo: true });
      const targetFolder: MediaFolderCategory =
        descriptor.kind === "video" ? "videos" : folderFilter !== "all" && folderFilter !== "videos" ? folderFilter : "images";
      const uploaded = await onUploadMedia(file, { folder: targetFolder, allowVideo: true });
      setSelectedMediaId(uploaded.id);
    } catch (err) {
      setLocalUploadError(err instanceof Error ? err.message : "Échec de l'import");
    } finally {
      setLocalUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveRenameOrFolder = async (item: MediaGalleryItem, patch: { name?: string; folder?: MediaFolderCategory }) => {
    const previousOverride = localOverrides[item.id];
    setLocalUploadError(null);
    setLocalOverrides((prev) => ({ ...prev, [item.id]: { ...prev[item.id], ...patch } }));
    if (onSaveConfig && !isSystemOrCatalogMedia(item.id)) {
      const source = storeConfig?.mediaGallery && storeConfig.mediaGallery.length > 0
        ? storeConfig.mediaGallery
        : enrichedGallery.filter((entry) => !isSystemOrCatalogMedia(entry.id));
      const updated = source.some((m) => m.id === item.id)
        ? source.map((m) => (m.id === item.id ? { ...m, ...patch } : m))
        : [{ ...item, ...patch }, ...source];
      try {
        await onSaveConfig({ mediaGallery: updated });
      } catch (err) {
        setLocalOverrides((prev) => {
          const next = { ...prev };
          if (previousOverride) next[item.id] = previousOverride;
          else delete next[item.id];
          return next;
        });
        setLocalUploadError(err instanceof Error ? err.message : "Échec de l'enregistrement des modifications du média.");
      }
    }
  };

  const executeDelete = async (id: string) => {
    if (!onDeleteMedia || isSystemOrCatalogMedia(id)) return;
    setDeletingId(id);
    setLocalUploadError(null);
    try {
      await onDeleteMedia(id);
      if (selectedMediaId === id) setSelectedMediaId(null);
    } catch (err: unknown) {
      setLocalUploadError(err instanceof Error ? err.message : "Échec de la suppression du média.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSearchChange = (q: string) => { setSearchQuery(q); setVisibleLimit(40); };
  const handleTypeChange = (t: "all" | "image" | "video") => { setTypeFilter(t); setVisibleLimit(40); };
  const handleFolderChange = (f: "all" | MediaFolderCategory) => { setFolderFilter(f); setVisibleLimit(40); };

  return (
    <div className="p-4 space-y-4 select-none" data-testid="media-inspector-panel">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--studio-border)]">
        <div>
          <h3 className="text-[13px] font-semibold text-[var(--studio-black)]">Médiathèque</h3>
          <p className="text-[11px] text-[var(--studio-muted)] mt-0.5">Images, vidéos et vérification d&apos;usage</p>
        </div>
        {onUploadMedia && (
          <div>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" onChange={handleFileChange} className="hidden" data-testid="media-file-input" />
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading} data-testid="media-upload-btn" className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] rounded-lg text-[11.5px] font-medium disabled:opacity-60 cursor-pointer">
              {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>Importer</span>
            </button>
          </div>
        )}
      </div>

      {isUploading && (
        <div className="p-2.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] space-y-1.5" data-testid="media-upload-progress">
          <div className="flex justify-between text-[11px] font-semibold text-[var(--studio-text)]">
            <span>Envoi sécurisé en cours...</span>
            <span className="tabular-nums">{Math.max(0, Math.min(100, Math.round(uploadProgress)))}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--studio-border-strong)] overflow-hidden">
            <div className="h-full bg-[var(--studio-primary)] transition-[width] duration-200" style={{ width: `${Math.max(5, Math.min(100, uploadProgress))}%` }} />
          </div>
        </div>
      )}

      {displayedError && (
        <div role="alert" className="p-2.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-red-ink)]/40 text-[11px] text-[var(--studio-red-ink)] font-medium" data-testid="media-upload-error">{displayedError}</div>
      )}

      <div className="space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--studio-muted)] absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text" aria-label="Rechercher un média" value={searchQuery} onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Rechercher par nom de fichier..." data-testid="media-search-input"
            className="w-full h-8.5 ps-8 pe-3 text-xs bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] rounded-lg text-[var(--studio-black)] focus:bg-[var(--studio-white)] focus:border-[var(--studio-focus)] focus:outline-none"
          />
        </div>
        <div className="flex gap-1" role="group" aria-label="Filtrer par type" data-testid="media-type-tabs">
          {(["all", "image", "video"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={typeFilter === t} data-testid={`media-type-tab-${t}`} onClick={() => handleTypeChange(t)} className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${typeFilter === t ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface-subtle)] text-[var(--studio-text)] border-[var(--studio-border)]"}`}>
              {t === "all" ? "Tout" : t === "image" ? "Images" : "Vidéos"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrer par dossier" data-testid="media-folder-tabs">
          {FOLDER_TABS.map((tab) => (
            <button key={tab.id} type="button" aria-pressed={folderFilter === tab.id} data-testid={`media-folder-tab-${tab.id}`} onClick={() => handleFolderChange(tab.id)} className={`px-2 py-1 rounded-md text-[10.5px] font-medium border cursor-pointer ${folderFilter === tab.id ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary)] border-[var(--studio-primary)]" : "bg-[var(--studio-white)] text-[var(--studio-text)] border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]"}`}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {selectedMedia && (
        <MediaSelectedInspector
          key={selectedMedia.id} selectedMedia={selectedMedia} allMedia={enrichedGallery}
          selectedUsages={selectedUsages} copiedUrl={copiedUrl} dims={localOverrides[selectedMedia.id]?.dims}
          deletingId={deletingId} onCopy={handleCopy} onApplyToSection={onSelectMediaUrl}
          onDetectedDimensions={(id, dims) => setLocalOverrides((prev) => ({ ...prev, [id]: { ...prev[id], dims } }))}
          onSaveRenameOrFolder={handleSaveRenameOrFolder}
          onConfirmDelete={onDeleteMedia ? executeDelete : undefined} onReplaceUrl={onReplaceMediaUrl}
        />
      )}

      {filteredMedia.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50/60 p-4">
          <ImageIcon className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
          <p className="text-xs font-medium text-slate-700">Aucun média dans ce filtre</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            {filteredMedia.slice(0, visibleLimit).map((item) => (
              <MediaCard
                key={item.id} item={item} isSelected={selectedMediaId === item.id} isCopied={copiedUrl === item.url}
                inUseCount={(usageIndex.get((item.url || "").trim()) || []).length}
                onSelect={() => setSelectedMediaId(item.id)}
                onCopy={handleCopy}
              />
            ))}
          </div>
          {filteredMedia.length > visibleLimit && (
            <button type="button" onClick={() => setVisibleLimit((prev) => prev + 40)} className="w-full py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
              Afficher +{Math.min(40, filteredMedia.length - visibleLimit)} médias
            </button>
          )}
        </div>
      )}
    </div>
  );
};

