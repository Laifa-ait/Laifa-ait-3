import React, { useRef, useState } from "react";
import { AlertCircle, AlertTriangle, Check, FolderOpen, Link2, ShoppingBag, Layers, Trash2, Upload } from "lucide-react";
import { toast } from "react-hot-toast";
import { Product } from "../../../../../../domains/product/product.types";
import { STUDIO_BACKDROP_PRESETS } from "./studioStockPhotos";
import { useStudioMediaContext } from "../../../context/StudioMediaContext";
import { validateMediaFile } from "../../../utils/studioMediaValidation";
import { evaluateImageRatioMismatch } from "../../../utils/imageRatioCheck";
import { isOversizedInlineDataUri } from "../../../../../../security/studioInlineMediaGuard";

interface StudioImagePickerProps {
  label: string; value: string; onChange: (newUrl: string) => void;
  products?: Product[]; placeholder?: string; compact?: boolean; expectedAspectRatio?: number;
}

export const StudioImagePicker: React.FC<StudioImagePickerProps> = ({
  label, value, onChange, products = [], placeholder = "https://...", compact = false, expectedAspectRatio,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { mediaGallery, onUploadMedia, uploadProgress = 0 } = useStudioMediaContext();
  const [pickerMode, setPickerMode] = useState<"none" | "library" | "products" | "stock" | "url">("none");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [brokenPreviewUrl, setBrokenPreviewUrl] = useState<string | null>(null);
  const [ratioWarning, setRatioWarning] = useState<string | null>(null);
  const libraryPhotos = mediaGallery.filter((m) => m.type === "image");
  const productPhotos = products
    .map((p) => ({ id: p.id, title: p.name, url: Array.isArray(p.images) && p.images[0] ? p.images[0] : p.image || "" }))
    .filter((p) => Boolean(p.url));

  const applyUrl = (nextUrl: string) => {
    if (isOversizedInlineDataUri(nextUrl)) {
      const msg = "Image Base64 trop volumineuse bloquée. Importez la photo via « Importer une photo » ou utilisez une URL HTTPS.";
      setUploadError(msg); toast.error(msg); return;
    }
    setUploadError(null); setBrokenPreviewUrl(null); setRatioWarning(null); onChange(nextUrl);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null); setIsUploading(true);
    try {
      await validateMediaFile(file, { allowVideo: false });
      if (!onUploadMedia) throw new Error("Import sécurisé indisponible dans ce contexte. Utilisez la Médiathèque ou une URL HTTPS.");
      const item = await onUploadMedia(file, { folder: "images", allowVideo: false });
      applyUrl(item.url); setPickerMode("none");
      toast.success("Photo importée dans votre médiathèque et appliquée");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Échec de l'import de l'image.";
      setUploadError(msg); toast.error(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const isPreviewBroken = Boolean(value && brokenPreviewUrl === value);
  const tabBtnClass = (active: boolean) =>
    `min-h-[30px] px-2 rounded-md border text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${
      active
        ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]"
        : "border-[var(--studio-border)] bg-[var(--studio-white)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
    }`;

  return (
    <div data-testid="studio-image-picker-root" className="space-y-2 bg-[var(--studio-white)] p-2.5 rounded-xl border border-[var(--studio-border)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--studio-text)]">{label}</span>
        {value && (
          <button type="button" onClick={() => applyUrl("")} className="text-[10.5px] font-medium text-[var(--studio-red-ink)] hover:opacity-80 flex items-center gap-0.5 cursor-pointer">
            <Trash2 className="w-3 h-3" /><span>Retirer</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label={`Changer l'image : ${label}`}
          className={`${compact ? "w-12 h-12" : "w-16 h-16"} rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] overflow-hidden shrink-0 flex items-center justify-center cursor-pointer relative group`}
          title="Cliquer pour remplacer la photo"
        >
          {value && !isPreviewBroken ? (
            <img
              src={value} alt={label} onError={() => { setBrokenPreviewUrl(value); setRatioWarning(null); }}
              onLoad={(e) => {
                if (!expectedAspectRatio) return;
                const adv = evaluateImageRatioMismatch(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight, expectedAspectRatio);
                setRatioWarning(adv.hasMismatch ? adv.message : null);
              }}
              className="w-full h-full object-cover"
            />
          ) : value && isPreviewBroken ? (
            <span data-testid="image-picker-broken-badge" className="flex flex-col items-center justify-center text-[var(--studio-red-ink)] p-1 text-center">
              <AlertCircle className="w-4 h-4" /><span className="text-[8px] font-bold">Brisée</span>
            </span>
          ) : (
            <Upload className="w-4 h-4 text-[var(--studio-muted)]" />
          )}
          <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-semibold text-center px-1 transition-opacity">Changer</span>
        </button>

        <div className="flex-1 grid grid-cols-2 gap-1.5">
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleFileChange} className="hidden" data-testid="image-picker-file-input" />
          <button
            type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}
            data-testid="image-picker-upload-btn"
            className="col-span-2 min-h-[32px] px-2.5 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-white)] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploading ? `Envoi ${Math.round(uploadProgress)}%...` : "Importer une photo"}</span>
          </button>

          <button type="button" data-testid="image-picker-library-btn" aria-pressed={pickerMode === "library"} onClick={() => setPickerMode(pickerMode === "library" ? "none" : "library")} className={`col-span-2 ${tabBtnClass(pickerMode === "library")}`}>
            <FolderOpen className="w-3 h-3" /><span>Médiathèque ({libraryPhotos.length})</span>
          </button>
          <button type="button" data-testid="image-picker-products-btn" aria-pressed={pickerMode === "products"} onClick={() => setPickerMode(pickerMode === "products" ? "none" : "products")} className={tabBtnClass(pickerMode === "products")}>
            <ShoppingBag className="w-3 h-3" /><span>Produits ({productPhotos.length})</span>
          </button>
          <button type="button" data-testid="image-picker-stock-btn" aria-pressed={pickerMode === "stock"} onClick={() => setPickerMode(pickerMode === "stock" ? "none" : "stock")} className={tabBtnClass(pickerMode === "stock")}>
            <Layers className="w-3 h-3" /><span>Fonds studio</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div role="alert" data-testid="image-picker-upload-error" className="p-2 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-red-ink)]/40 text-[10.5px] font-medium text-[var(--studio-red-ink)]">{uploadError}</div>
      )}
      {ratioWarning && (
        <div data-testid="image-picker-ratio-warning" className="flex items-start gap-1.5 p-2 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-amber-ink)]/40 text-[10.5px] text-[var(--studio-amber-ink)]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--studio-amber-ink)]" />
          <span>{ratioWarning}</span>
        </div>
      )}

      <div className="flex items-center justify-between pt-0.5">
        <button
          type="button" data-testid="image-picker-url-btn" aria-expanded={pickerMode === "url"}
          onClick={() => setPickerMode(pickerMode === "url" ? "none" : "url")}
          className="text-[10.5px] font-medium text-[var(--studio-muted)] hover:text-[var(--studio-text)] flex items-center gap-1 cursor-pointer"
        >
          <Link2 className="w-3 h-3" />
          <span>{pickerMode === "url" ? "Masquer l'URL" : "Coller une URL d'image"}</span>
        </button>
      </div>

      {pickerMode === "url" && (
        <input
          type="url" dir="ltr" aria-label="URL de l'image" data-testid="image-picker-url-input"
          value={value.startsWith("data:") ? "" : value} onChange={(e) => applyUrl(e.target.value)}
          placeholder={placeholder}
          className="h-8 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] px-2.5 text-[11px] font-mono text-[var(--studio-text)] placeholder:text-[var(--studio-muted)] focus:border-[var(--studio-focus)] focus:bg-[var(--studio-white)] focus:outline-none"
        />
      )}

      {pickerMode === "library" && (
        <div className="pt-2 border-t border-[var(--studio-border)]" data-testid="image-picker-library-grid">
          {libraryPhotos.length === 0 ? (
            <p className="text-[11px] text-[var(--studio-muted)] py-2 text-center">Aucun visuel dans votre médiathèque. Importez une image ci-dessus.</p>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-0.5">
              {libraryPhotos.map((item) => {
                const isSelected = value === item.url;
                return (
                  <button key={item.id} type="button" data-testid={`image-picker-library-item-${item.id}`} aria-pressed={isSelected}
                    onClick={() => { applyUrl(item.url); setPickerMode("none"); }}
                    className={`group relative aspect-square rounded-lg overflow-hidden border transition-[border-color,transform] cursor-pointer ${isSelected ? "border-[var(--studio-primary)] ring-2 ring-[var(--studio-focus)]/30" : "border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]"}`}
                    title={item.name || item.id}>
                    <img src={item.url} alt={item.name || "Média"} className="w-full h-full object-cover" />
                    {isSelected && <div className="absolute inset-0 bg-black/45 flex items-center justify-center"><Check className="w-4 h-4 text-white" /></div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {pickerMode === "products" && (
        <div className="pt-2 border-t border-[var(--studio-border)]">
          {productPhotos.length === 0 ? (
            <p className="text-[11px] text-[var(--studio-muted)] py-2 text-center">Aucun produit avec photo dans votre catalogue.</p>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-0.5">
              {productPhotos.map((item) => {
                const isSelected = value === item.url;
                return (
                  <button key={item.id} type="button" data-testid={`image-picker-product-item-${item.id}`} aria-pressed={isSelected}
                    onClick={() => { applyUrl(item.url); setPickerMode("none"); }}
                    className={`group relative aspect-square rounded-lg overflow-hidden border transition-[border-color,transform] cursor-pointer ${isSelected ? "border-[var(--studio-primary)] ring-2 ring-[var(--studio-focus)]/30" : "border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]"}`}
                    title={item.title}>
                    <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                    {isSelected && <div className="absolute inset-0 bg-black/45 flex items-center justify-center"><Check className="w-4 h-4 text-white" /></div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {pickerMode === "stock" && (
        <div className="pt-2 border-t border-[var(--studio-border)] grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto p-0.5">
          {STUDIO_BACKDROP_PRESETS.map((stock, idx) => {
            const isSelected = value === stock.url;
            return (
              <button key={stock.label} type="button" data-testid={`image-picker-stock-item-${idx}`} aria-pressed={isSelected}
                onClick={() => { applyUrl(stock.url); setPickerMode("none"); }}
                className={`group relative aspect-square rounded-lg overflow-hidden border transition-[border-color,transform] cursor-pointer ${isSelected ? "border-[var(--studio-primary)] ring-2 ring-[var(--studio-focus)]/30" : "border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]"}`}
                title={stock.label}>
                <img src={stock.url} alt={stock.label} className="w-full h-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[8.5px] font-medium px-1 py-0.5 truncate">{stock.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
