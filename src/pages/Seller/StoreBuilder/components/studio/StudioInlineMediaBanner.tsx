import React, { useMemo, useState } from "react";
import { AlertTriangle, Trash2, UploadCloud } from "lucide-react";
import { toast } from "react-hot-toast";
import type {
  CustomPageSection,
  MediaFolderCategory,
  MediaGalleryItem,
} from "../../../../../domains/seller/customPage.types";
import {
  clearOversizedInlineMedia,
  dataUriToImageFile,
  deduplicateOversizedHeroMedia,
  inspectSectionsInlineMedia,
  replaceOversizedInlineMedia,
} from "../../../../../security/studioInlineMediaGuard";

interface StudioInlineMediaBannerProps {
  sections?: CustomPageSection[];
  onUploadMedia?: (
    file: File,
    options?: { folder?: MediaFolderCategory; allowVideo?: boolean }
  ) => Promise<MediaGalleryItem>;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
}

export const StudioInlineMediaBanner: React.FC<StudioInlineMediaBannerProps> = ({
  sections,
  onUploadMedia,
  onReplaceSections,
}) => {
  const [isWorking, setIsWorking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const diag = useMemo(() => inspectSectionsInlineMedia(sections), [sections]);

  if (!sections || !onReplaceSections || !diag.hasOversizedInlineDataUri) {
    return null;
  }

  const totalKb = Math.max(1, Math.round(diag.inlineDataUriBytes / 1024));
  const uniqueUris = Array.from(new Set(diag.oversizedFields.map((f) => f.value)));
  const uniquePaths = Array.from(new Set(diag.oversizedFields.map((f) => f.fieldPath))).slice(0, 4);
  const canMigrateRaster = Boolean(onUploadMedia) && uniqueUris.some((uri) => !uri.slice(0, 32).toLowerCase().startsWith("data:image/svg+xml"));

  const handleMigrateToStorage = async () => {
    if (!onUploadMedia || isWorking) return;
    setIsWorking(true); setActionError(null); setConfirmClear(false);
    try {
      const deduped = deduplicateOversizedHeroMedia(sections).sections;
      const currentDiag = inspectSectionsInlineMedia(deduped);
      const targets = Array.from(new Set(currentDiag.oversizedFields.map((f) => f.value)));
      const replacements = new Map<string, string>();
      let failedCount = 0;
      let lastFailureReason = "";
      for (let i = 0; i < targets.length; i++) {
        const uri = targets[i];
        const file = dataUriToImageFile(uri, `hero_migrated_${Date.now()}_${i + 1}`);
        if (!file) { failedCount += 1; lastFailureReason = "Format Base64 non raster (ex. SVG)."; continue; }
        try {
          const item = await onUploadMedia(file, { folder: "banners", allowVideo: false });
          if (item?.url && /^https?:\/\//i.test(item.url)) replacements.set(uri, item.url);
          else { failedCount += 1; lastFailureReason = "Firebase Storage n'a pas retourné d'URL HTTPS."; }
        } catch (err) {
          failedCount += 1;
          lastFailureReason = err instanceof Error && err.message ? err.message.slice(0, 180) : "Erreur Storage inconnue.";
        }
      }
      if (replacements.size > 0) {
        const { sections: nextSections, replacedCount } = replaceOversizedInlineMedia(deduped, replacements);
        onReplaceSections(nextSections);
        toast.success(`${replacedCount} référence(s) Base64 migrée(s) vers Firebase Storage.`);
      }
      if (failedCount > 0) {
        const reasonSuffix = lastFailureReason ? ` Détail : ${lastFailureReason}` : "";
        const msg = replacements.size === 0
          ? `Migration vers Firebase Storage impossible.${reasonSuffix} Utilisez « Retirer pour débloquer » puis ajoutez une URL HTTPS.`
          : `${failedCount} image(s) non migrée(s).${reasonSuffix}`;
        setActionError(msg); toast.error(msg);
      }
    } finally { setIsWorking(false); }
  };

  const handleConfirmClear = () => {
    if (isWorking) return;
    setIsWorking(true); setActionError(null);
    try {
      const { sections: nextSections, clearedCount } = clearOversizedInlineMedia(sections);
      onReplaceSections(nextSections); setConfirmClear(false);
      toast.success(`${clearedCount} image(s) Base64 retirée(s). Si la bannière bleue « Brouillon local » apparaît, cliquez « Ignorer ».`);
    } finally { setIsWorking(false); }
  };

  return (
    <div role="alert" data-testid="studio-oversized-media-banner" className="shrink-0 bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-amber-ink)]/40 px-4 py-2 flex flex-col gap-2 text-xs text-[var(--studio-black)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--studio-amber-ink)] shrink-0" />
            <span className="font-medium">
              {diag.oversizedDataUriCount} image{diag.oversizedDataUriCount > 1 ? "s" : ""} Base64 détectée{diag.oversizedDataUriCount > 1 ? "s" : ""} (~{totalKb} Ko
              {diag.duplicateOversizedFieldCount > 0 ? `, dont ${diag.duplicateOversizedFieldCount} doublon${diag.duplicateOversizedFieldCount > 1 ? "s" : ""}` : ""}) — sauvegarde serveur bloquée.
            </span>
          </div>
          {uniquePaths.length > 0 && (
            <div data-testid="studio-inline-media-paths" className="flex flex-wrap gap-1 ps-6">
              {uniquePaths.map((p) => (
                <code key={p} className="px-1.5 py-0.5 rounded bg-[var(--studio-white)] border border-[var(--studio-amber-ink)]/30 text-[10px] font-mono text-[var(--studio-amber-ink)]">{p}</code>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canMigrateRaster && (
            <button type="button" disabled={isWorking} data-testid="studio-migrate-inline-media-btn" onClick={() => void handleMigrateToStorage()} className="min-h-[30px] px-2.5 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50">
              <UploadCloud className="w-3.5 h-3.5" /><span>{isWorking ? "Migration..." : "Migrer vers Storage"}</span>
            </button>
          )}
          <button type="button" disabled={isWorking} data-testid="studio-clear-inline-media-btn" onClick={() => setConfirmClear(true)} className="min-h-[30px] px-2.5 rounded-lg border border-[var(--studio-amber-ink)]/40 bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-amber-ink)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50">
            <Trash2 className="w-3.5 h-3.5" /><span>Retirer pour débloquer</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div role="alert" data-testid="studio-inline-media-error" className="text-[11px] font-medium text-[var(--studio-red-ink)] bg-[var(--studio-white)] border border-[var(--studio-red-ink)]/40 rounded-md px-2.5 py-1.5">{actionError}</div>
      )}

      {confirmClear && (
        <div role="alertdialog" aria-label="Confirmer le retrait des images Base64" data-testid="studio-clear-inline-media-confirm" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--studio-white)] border border-[var(--studio-red-ink)]/40 px-3 py-2 text-[11px] text-[var(--studio-black)]">
          <span className="font-medium">
            Les images Base64 seront vidées mais tous vos textes, couleurs et réglages resteront intacts (annulable avec Ctrl+Z). Cliquez ensuite « Ignorer » sur la bannière bleue de brouillon local si elle s&apos;affiche.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isWorking}
              onClick={() => setConfirmClear(false)}
              className="min-h-[28px] px-2.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={isWorking}
              data-testid="studio-confirm-clear-inline-media-btn"
              onClick={handleConfirmClear}
              className="min-h-[28px] px-2.5 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              Confirmer le retrait
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
