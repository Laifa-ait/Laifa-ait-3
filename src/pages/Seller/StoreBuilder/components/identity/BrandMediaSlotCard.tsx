import React, { useRef, useState } from "react";
import { AlertCircle, Check, FolderOpen, Image as ImageIcon, Link2, Trash2, Upload } from "lucide-react";
import { toast } from "react-hot-toast";
import { MediaFolderCategory, MediaGalleryItem } from "../../../../../domains/seller/customPage.types";
import { useStudioMediaContext } from "../../context/StudioMediaContext";
import { validateMediaFile } from "../../utils/studioMediaValidation";
import { isSafeStudioUrl } from "../../../../../security/studioUrlSecurity";

export type BrandSlotKey = "logo" | "banner" | "og";

export interface BrandMediaSlotCardProps {
  slotKey: BrandSlotKey;
  title: string;
  hint: string;
  folder: MediaFolderCategory;
  aspectClass: string;
  value: string;
  onChange: (url: string) => void;
}

export const BrandMediaSlotCard: React.FC<BrandMediaSlotCardProps> = ({
  slotKey, title, hint, folder, aspectClass, value, onChange,
}) => {
  const mediaCtx = useStudioMediaContext();
  const mediaGallery = mediaCtx?.mediaGallery ?? [];
  const onUploadMedia = mediaCtx?.onUploadMedia;
  const uploadProgress = mediaCtx?.uploadProgress ?? 0;
  const [drawerMode, setDrawerMode] = useState<"none" | "library" | "url">("none");
  const [showAllFolders, setShowAllFolders] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allImages = mediaGallery.filter((m) => m.type === "image");
  const folderMatches = allImages.filter((item) => item.folder === folder);
  const visibleItems: MediaGalleryItem[] = !showAllFolders && folderMatches.length > 0 ? folderMatches : allImages;
  const isBroken = Boolean(value && brokenUrl === value);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      await validateMediaFile(file, { allowVideo: false });
      if (!onUploadMedia) {
        throw new Error("Import sécurisé indisponible ici. Choisissez depuis la Médiathèque ou collez une URL HTTPS.");
      }
      const uploaded = await onUploadMedia(file, { folder, allowVideo: false });
      setBrokenUrl(null);
      onChange(uploaded.url);
      setDrawerMode("none");
      toast.success(`${title} importé et appliqué`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Échec de l'import de l'image.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const applyManualUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onChange("");
      setError(null);
      setDrawerMode("none");
      return;
    }
    if (!isSafeStudioUrl(trimmed)) {
      setError("URL invalide : utilisez un lien HTTPS sécurisé.");
      return;
    }
    setBrokenUrl(null);
    setError(null);
    onChange(trimmed);
    setDrawerMode("none");
  };

  return (
    <div data-testid={`brand-media-slot-${slotKey}`} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[11.5px] font-semibold text-slate-900 block truncate">{title}</span>
          <span className="text-[10px] text-slate-500 block truncate">{hint}</span>
        </div>
        {value && (
          <button
            type="button" data-testid={`brand-media-remove-${slotKey}`} onClick={() => onChange("")}
            className="text-[10.5px] font-medium text-[var(--studio-red-ink,#be123c)] hover:opacity-80 inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /><span>Retirer</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()} title={`Importer : ${title}`}
          aria-label={`Importer ou changer : ${title}`}
          className={`${aspectClass} border border-[var(--studio-border)] bg-[var(--studio-surface)] overflow-hidden shrink-0 flex items-center justify-center cursor-pointer relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-focus)]`}
        >
          {value && !isBroken ? (
            <img src={value} alt={title} onError={() => setBrokenUrl(value)} className="w-full h-full object-cover" />
          ) : value && isBroken ? (
            <div className="flex flex-col items-center justify-center text-[var(--studio-red-ink,#be123c)] p-1">
              <AlertCircle className="w-3.5 h-3.5" /><span className="text-[8px] font-semibold">Brisée</span>
            </div>
          ) : (
            <ImageIcon className="w-4 h-4 text-[var(--studio-text-muted)]" />
          )}
          <div className="absolute inset-0 bg-slate-900/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-semibold transition-opacity">Changer</div>
        </button>

        <div className="flex-1 min-w-0 space-y-1.5">
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => void handleUpload(e)} className="hidden" data-testid={`brand-media-file-${slotKey}`} />
          <button
            type="button" disabled={isUploading} data-testid={`brand-media-upload-${slotKey}`} onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[34px] px-2.5 rounded-lg bg-[var(--studio-primary)] hover:opacity-90 text-[var(--studio-on-primary,#FFFFFF)] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-opacity cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3 h-3" /><span>{isUploading ? `Envoi ${Math.round(uploadProgress)}%...` : "Importer"}</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button" aria-pressed={drawerMode === "library"} data-testid={`brand-media-library-btn-${slotKey}`}
              onClick={() => { setShowAllFolders(false); setDrawerMode(drawerMode === "library" ? "none" : "library"); }}
              className={`min-h-[32px] px-2 rounded-md border text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${drawerMode === "library" ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface)] text-[var(--studio-text-secondary)] border-[var(--studio-border)] hover:bg-[var(--studio-hover)]"}`}
            >
              <FolderOpen className="w-3 h-3 shrink-0" /><span className="truncate">Médiathèque</span>
            </button>
            <button
              type="button" aria-pressed={drawerMode === "url"} data-testid={`brand-media-url-btn-${slotKey}`}
              onClick={() => { setUrlDraft(value); setDrawerMode(drawerMode === "url" ? "none" : "url"); }}
              className={`min-h-[32px] px-2 rounded-md border text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${drawerMode === "url" ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface)] text-[var(--studio-text-secondary)] border-[var(--studio-border)] hover:bg-[var(--studio-hover)]"}`}
            >
              <Link2 className="w-3 h-3 shrink-0" /><span>URL</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" data-testid={`brand-media-error-${slotKey}`} className="text-[10.5px] font-medium text-[var(--studio-red-ink,#be123c)] bg-[var(--studio-surface-muted)] border border-[var(--studio-red-ink,#be123c)]/40 rounded-md px-2 py-1.5">
          {error}
        </p>
      )}

      {drawerMode === "url" && (
        <div className="flex items-center gap-1.5 pt-1">
          <input
            type="url" aria-label={`URL ${title}`} value={urlDraft} data-testid={`brand-media-url-input-${slotKey}`}
            onChange={(e) => setUrlDraft(e.target.value)} placeholder="https://..."
            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[11px] font-mono text-[var(--studio-text)] focus:border-[var(--studio-primary)] focus:outline-none"
          />
          <button type="button" data-testid={`brand-media-url-apply-${slotKey}`} onClick={applyManualUrl} className="h-8 px-2.5 rounded-lg bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)] text-[11px] font-medium cursor-pointer shrink-0">OK</button>
        </div>
      )}

      {drawerMode === "library" && (
        <div className="pt-2 border-t border-[var(--studio-border)] space-y-2" data-testid={`brand-media-library-grid-${slotKey}`}>
          {folderMatches.length > 0 && folderMatches.length < allImages.length && (
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-medium text-[var(--studio-text-muted)]">
                {showAllFolders ? `Toutes les images (${allImages.length})` : `Dossier conseillé (${folderMatches.length})`}
              </span>
              <button type="button" onClick={() => setShowAllFolders((prev) => !prev)} className="font-semibold text-[var(--studio-focus)] hover:underline cursor-pointer">
                {showAllFolders ? "Filtrer le dossier" : "Voir toute la médiathèque"}
              </button>
            </div>
          )}
          {visibleItems.length === 0 ? (
            <p className="text-[10.5px] text-slate-500 text-center py-2">Aucune image disponible dans la médiathèque. Importez un fichier ci-dessus.</p>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto p-0.5">
              {visibleItems.map((item) => {
                const selected = value === item.url;
                return (
                  <button
                    key={item.id} type="button" data-testid={`brand-media-pick-${slotKey}-${item.id}`}
                    onClick={() => { setBrokenUrl(null); onChange(item.url); setDrawerMode("none"); }}
                    className={`relative aspect-square rounded-lg overflow-hidden border cursor-pointer ${selected ? "border-slate-900 ring-2 ring-slate-900/20" : "border-slate-200 hover:border-slate-400"}`}
                    title={item.name || item.id}
                  >
                    <img src={item.url} alt={item.name || "Média"} className="w-full h-full object-cover" />
                    {selected && <span className="absolute inset-0 bg-slate-900/45 flex items-center justify-center"><Check className="w-3.5 h-3.5 text-white" /></span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
