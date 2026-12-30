import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Film, Image as ImageIcon, Upload, X, FolderOpen, Loader2 } from "lucide-react";
import { useStudioMediaContext } from "../../context/StudioMediaContext";
import { isSafeClientPuckUrl } from "../puck.data";
import { evaluateImageRatioMismatch } from "../../utils/imageRatioCheck";

export interface MediaPickerFieldProps {
  label?: string;
  value?: string;
  onChange: (nextUrl: string) => void;
  allowVideo?: boolean;
  expectedAspectRatio?: number;
}

const STRICT_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const STRICT_MEDIA_ACCEPT = `${STRICT_IMAGE_ACCEPT},video/mp4,video/webm`;

function isVideoPreviewUrl(url: string, galleryType?: "image" | "video"): boolean {
  if (galleryType === "video") return true;
  if (galleryType === "image") return false;
  return /\.(mp4|webm)(\?|#|$)/i.test(url);
}

export const MediaPickerField: React.FC<MediaPickerFieldProps> = ({
  label = "Image",
  value = "",
  onChange,
  allowVideo = false,
  expectedAspectRatio,
}) => {
  const { mediaGallery, onUploadMedia, isUploading, uploadProgress, uploadError } =
    useStudioMediaContext();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [ratioWarning, setRatioWarning] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const safeValue = value && isSafeClientPuckUrl(value) ? value : "";
  const selectedGalleryItem = safeValue
    ? mediaGallery.find((item) => item.url === safeValue)
    : undefined;
  const isSelectedVideo = Boolean(safeValue) && isVideoPreviewUrl(safeValue, selectedGalleryItem?.type);
  const eligibleItems = mediaGallery.filter((item) =>
    allowVideo ? true : item.type === "image"
  );

  useEffect(() => {
    setPreviewBroken(false);
  }, [safeValue]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onUploadMedia) return;
    setUrlError(null);
    setRatioWarning(null);
    try {
      const uploaded = await onUploadMedia(file, {
        folder: "images",
        allowVideo,
      });
      if (uploaded?.url) {
        onChange(uploaded.url);
      }
    } catch (err: unknown) {
      setUrlError(err instanceof Error ? err.message : "Échec de l'import du média.");
    }
  };

  const handleManualUrlChange = (next: string) => {
    setRatioWarning(null);
    if (!next.trim() || isSafeClientPuckUrl(next)) {
      setUrlError(null);
      onChange(next);
    } else {
      setUrlError("Lien non autorisé : utilisez une URL HTTPS ou la médiathèque Olmart.");
    }
  };

  return (
    <div className="space-y-2 text-start">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-[var(--studio-black)]">{label}</span>
        {safeValue && (
          <button
            type="button"
            onClick={() => { setRatioWarning(null); setUrlError(null); onChange(""); }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--studio-red-ink)] hover:underline cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Retirer</span>
          </button>
        )}
      </div>

      {safeValue && !previewBroken ? (
        <div className="relative rounded-lg border border-[var(--studio-border)] overflow-hidden bg-[var(--studio-surface-subtle)] aspect-[16/9]">
          {isSelectedVideo ? (
            <video src={safeValue} muted controls playsInline preload="metadata" onError={() => setPreviewBroken(true)} className="w-full h-full object-cover" aria-label={label} />
          ) : (
            <img
              src={safeValue} alt={label} referrerPolicy="no-referrer" onError={() => setPreviewBroken(true)}
              onLoad={(e) => {
                if (!expectedAspectRatio) return;
                const advice = evaluateImageRatioMismatch(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight, expectedAspectRatio);
                setRatioWarning(advice.hasMismatch ? advice.message : null);
              }}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      ) : safeValue && previewBroken ? (
        <div className="rounded-lg border border-dashed border-[var(--studio-red)]/50 bg-[var(--studio-surface-subtle)] px-3 py-4 text-center">
          {isSelectedVideo ? <Film className="w-5 h-5 text-[var(--studio-red-ink)] mx-auto mb-1" /> : <ImageIcon className="w-5 h-5 text-[var(--studio-red-ink)] mx-auto mb-1" />}
          <p className="text-[11px] text-[var(--studio-red-ink)]">Aperçu indisponible. Vérifiez le lien ou remplacez le fichier.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface-subtle)] px-3 py-4 text-center">
          <ImageIcon className="w-5 h-5 text-[var(--studio-muted)] mx-auto mb-1" />
          <p className="text-[11px] text-[var(--studio-muted)]">Aucun média sélectionné</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!onUploadMedia || Boolean(isUploading)}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[11.5px] font-medium text-[var(--studio-black)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{uploadProgress ?? 0}%</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" />
              <span>Importer</span>
            </>
          )}
        </button>

        <button
          type="button"
          aria-expanded={galleryOpen}
          onClick={() => setGalleryOpen((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[11.5px] font-medium text-[var(--studio-black)] cursor-pointer whitespace-nowrap"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Médiathèque ({eligibleItems.length})</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={allowVideo ? STRICT_MEDIA_ACCEPT : STRICT_IMAGE_ACCEPT}
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      <input
        type="url"
        value={value}
        aria-label={`URL de ${label}`}
        onChange={(e) => handleManualUrlChange(e.target.value)}
        placeholder="https://..."
        className={`w-full h-8 px-2.5 rounded-md border bg-[var(--studio-white)] text-[11.5px] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] focus:outline-none ${
          urlError
            ? "border-[var(--studio-red)] focus:border-[var(--studio-red)]"
            : "border-[var(--studio-border-strong)] focus:border-[var(--studio-focus)]"
        }`}
      />

      {(urlError || uploadError) && (
        <p role="alert" className="text-[11px] text-[var(--studio-red-ink)]">
          {urlError || uploadError}
        </p>
      )}
      {ratioWarning && (
        <p
          data-testid="media-picker-ratio-warning"
          className="flex items-start gap-1.5 rounded-md border border-[var(--studio-amber)]/40 bg-[var(--studio-amber)]/10 px-2.5 py-1.5 text-[11px] text-[var(--studio-amber-ink)]"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--studio-amber-ink)]" />
          <span>{ratioWarning}</span>
        </p>
      )}

      {galleryOpen && (
        <div className="p-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] max-h-44 overflow-y-auto">
          {eligibleItems.length === 0 ? (
            <p className="text-[11px] text-[var(--studio-muted)] text-center py-3">
              Médiathèque vide. Importez un visuel ci-dessus.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {eligibleItems.slice(0, 24).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={value === item.url}
                  onClick={() => {
                    onChange(item.url);
                    setUrlError(null);
                    setGalleryOpen(false);
                  }}
                  title={item.name || "Sélectionner"}
                  className={`relative aspect-square rounded overflow-hidden border transition-colors cursor-pointer bg-[var(--studio-white)] ${
                    value === item.url
                      ? "border-[var(--studio-accent-teal)] ring-2 ring-[var(--studio-focus-ring)]"
                      : "border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]"
                  }`}
                >
                  {item.type === "video" ? (
                    <>
                      <video
                        src={item.url}
                        muted
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 end-1 px-1 py-0.5 rounded bg-black/70 text-white text-[9px] font-semibold inline-flex items-center gap-0.5">
                        <Film className="w-2.5 h-2.5" />
                      </span>
                    </>
                  ) : (
                    <img
                      src={item.url}
                      alt={item.name || "Média"}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
