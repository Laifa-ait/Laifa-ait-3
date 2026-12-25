import React, { useRef, useState } from "react";
import { AlertTriangle, Image as ImageIcon, Upload, X, FolderOpen, Loader2 } from "lucide-react";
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const safeValue = value && isSafeClientPuckUrl(value) ? value : "";
  const eligibleItems = mediaGallery.filter((item) =>
    allowVideo ? true : item.type === "image"
  );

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
        <span className="text-[11.5px] font-semibold text-slate-700">{label}</span>
        {safeValue && (
          <button
            type="button"
            onClick={() => { setRatioWarning(null); onChange(""); }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Retirer</span>
          </button>
        )}
      </div>

      {safeValue ? (
        <div className="relative rounded-lg border border-slate-200 overflow-hidden bg-slate-50 aspect-[16/9]">
          <img
            src={safeValue}
            alt={label}
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              if (!expectedAspectRatio) return;
              const advice = evaluateImageRatioMismatch(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight, expectedAspectRatio);
              setRatioWarning(advice.hasMismatch ? advice.message : null);
            }}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center">
          <ImageIcon className="w-5 h-5 text-slate-400 mx-auto mb-1" />
          <p className="text-[11px] text-slate-500">Aucun média sélectionné</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          disabled={!onUploadMedia || Boolean(isUploading)}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11.5px] font-medium text-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
          onClick={() => setGalleryOpen((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11.5px] font-medium text-slate-800 cursor-pointer whitespace-nowrap"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Médiathèque ({eligibleItems.length})</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={allowVideo ? "image/*,video/mp4,video/webm" : "image/*"}
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      <input
        type="url"
        value={value}
        onChange={(e) => handleManualUrlChange(e.target.value)}
        placeholder="https://..."
        className="w-full h-8 px-2.5 rounded-md border border-slate-200 bg-white text-[11.5px] text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
      />

      {(urlError || uploadError) && (
        <p className="text-[11px] text-rose-600">{urlError || uploadError}</p>
      )}
      {ratioWarning && (
        <p
          data-testid="media-picker-ratio-warning"
          className="flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
          <span>{ratioWarning}</span>
        </p>
      )}

      {galleryOpen && (
        <div className="p-2 rounded-lg border border-slate-200 bg-slate-50 max-h-44 overflow-y-auto">
          {eligibleItems.length === 0 ? (
            <p className="text-[11px] text-slate-500 text-center py-3">
              Médiathèque vide. Importez un visuel ci-dessus.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {eligibleItems.slice(0, 24).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChange(item.url);
                    setGalleryOpen(false);
                  }}
                  title={item.name || "Sélectionner"}
                  className={`aspect-square rounded overflow-hidden border transition-colors cursor-pointer ${
                    value === item.url
                      ? "border-[#005BD3] ring-2 ring-[#005BD3]/30"
                      : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <img
                    src={item.url}
                    alt={item.name || "Média"}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
