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
  const canMigrateRaster =
    Boolean(onUploadMedia) &&
    uniqueUris.some((uri) => !uri.slice(0, 32).toLowerCase().startsWith("data:image/svg+xml"));

  const handleMigrateToStorage = async () => {
    if (!onUploadMedia || isWorking) return;
    setIsWorking(true);
    setActionError(null);
    setConfirmClear(false);
    try {
      const deduped = deduplicateOversizedHeroMedia(sections).sections;
      const currentDiag = inspectSectionsInlineMedia(deduped);
      const targets = Array.from(new Set(currentDiag.oversizedFields.map((f) => f.value)));
      const replacements = new Map<string, string>();
      let failedCount = 0;

      for (let i = 0; i < targets.length; i++) {
        const uri = targets[i];
        const file = dataUriToImageFile(uri, `hero_migrated_${Date.now()}_${i + 1}`);
        if (!file) {
          failedCount += 1;
          continue;
        }
        try {
          const item = await onUploadMedia(file, { folder: "banners", allowVideo: false });
          if (item?.url && /^https?:\/\//i.test(item.url)) {
            replacements.set(uri, item.url);
          } else {
            failedCount += 1;
          }
        } catch {
          failedCount += 1;
        }
      }

      if (replacements.size > 0) {
        const { sections: nextSections, replacedCount } = replaceOversizedInlineMedia(deduped, replacements);
        onReplaceSections(nextSections);
        toast.success(`${replacedCount} référence(s) Base64 migrée(s) vers Firebase Storage.`);
      }
      if (failedCount > 0) {
        const msg =
          replacements.size === 0
            ? "Migration impossible vers Firebase Storage (stockage indisponible ou format non raster). Remplacez l'image via une URL HTTPS ou retirez-la pour débloquer la sauvegarde."
            : `${failedCount} image(s) n'ont pas pu être migrées vers Storage.`;
        setActionError(msg);
        toast.error(msg);
      }
    } finally {
      setIsWorking(false);
    }
  };

  const handleConfirmClear = () => {
    if (isWorking) return;
    setIsWorking(true);
    setActionError(null);
    try {
      const { sections: nextSections, clearedCount } = clearOversizedInlineMedia(sections);
      onReplaceSections(nextSections);
      setConfirmClear(false);
      toast.success(
        `${clearedCount} image(s) Base64 retirée(s). Vos textes et réglages sont conservés — vous pouvez maintenant enregistrer.`
      );
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div
      role="alert"
      data-testid="studio-oversized-media-banner"
      className="shrink-0 bg-amber-50 border-b border-amber-300 px-4 py-2 flex flex-col gap-2 text-xs text-amber-950"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span className="font-medium">
            {diag.oversizedDataUriCount} image{diag.oversizedDataUriCount > 1 ? "s" : ""} volumineuse
            {diag.oversizedDataUriCount > 1 ? "s" : ""} en Base64 détectée
            {diag.oversizedDataUriCount > 1 ? "s" : ""} (~{totalKb} Ko
            {diag.largestFieldPath ? ` dans ${diag.largestFieldPath}` : ""}) — la sauvegarde serveur est bloquée.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canMigrateRaster && (
            <button
              type="button"
              disabled={isWorking}
              data-testid="studio-migrate-inline-media-btn"
              onClick={() => void handleMigrateToStorage()}
              className="h-7 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{isWorking ? "Migration..." : "Migrer vers Storage"}</span>
            </button>
          )}
          <button
            type="button"
            disabled={isWorking}
            data-testid="studio-clear-inline-media-btn"
            onClick={() => setConfirmClear(true)}
            className="h-7 px-2.5 rounded-lg border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Retirer pour débloquer</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div data-testid="studio-inline-media-error" className="text-[11px] font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
          {actionError}
        </div>
      )}

      {confirmClear && (
        <div
          data-testid="studio-clear-inline-media-confirm"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-950"
        >
          <span className="font-medium">
            Les images Base64 seront vidées mais tous vos textes, couleurs et réglages resteront intacts (annulable avec Ctrl+Z). Continuer ?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isWorking}
              onClick={() => setConfirmClear(false)}
              className="h-6.5 px-2.5 rounded-md border border-rose-200 bg-white hover:bg-rose-100 text-rose-800 font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={isWorking}
              data-testid="studio-confirm-clear-inline-media-btn"
              onClick={handleConfirmClear}
              className="h-6.5 px-2.5 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              Confirmer le retrait
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
