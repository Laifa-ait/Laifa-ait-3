import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { EditorialMosaicTile } from "../../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../../domains/product/product.types";

interface EditorialMosaicEditorProps {
  settings: Record<string, unknown>;
  products: Product[];
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  inputClass: string;
  labelClass: string;
}

export const EditorialMosaicEditor: React.FC<EditorialMosaicEditorProps> = ({
  settings,
  products,
  onSettingsChange,
  inputClass,
  labelClass,
}) => {
  const tiles: EditorialMosaicTile[] = Array.isArray(settings.tiles)
    ? (settings.tiles as EditorialMosaicTile[])
    : [];

  const updateTile = (idx: number, patch: Partial<EditorialMosaicTile>) => {
    const next = tiles.map((tile, i) => (i === idx ? { ...tile, ...patch } : tile));
    onSettingsChange("tiles", next);
  };

  const addTile = () => {
    if (tiles.length >= 6) return;
    onSettingsChange("tiles", [
      ...tiles,
      { id: `tile_${Date.now()}`, title: `Cadre ${tiles.length + 1}`, ctaText: "Découvrir", link: "#catalog" },
    ]);
  };

  const removeTile = (idx: number) => {
    onSettingsChange("tiles", tiles.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3" data-testid="editorial-mosaic-editor">
      <label className={labelClass}>
        <span>Sur-titre</span>
        <input type="text" value={String(settings.kicker || "")} onChange={(e) => onSettingsChange("kicker", e.target.value)} className={inputClass} />
      </label>
      <label className={labelClass}>
        <span>Titre</span>
        <input type="text" value={String(settings.title || "")} onChange={(e) => onSettingsChange("title", e.target.value)} className={inputClass} />
      </label>
      <label className={labelClass}>
        <span>Sous-titre</span>
        <textarea rows={2} value={String(settings.subtitle || "")} onChange={(e) => onSettingsChange("subtitle", e.target.value)} className="w-full rounded-lg border border-[var(--studio-border)] bg-white px-3 py-2 text-[12px] text-[var(--studio-black)] focus:border-[var(--studio-primary)] focus:outline-none" />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className={labelClass}>
          <span>Disposition</span>
          <select value={String(settings.layout || "hero-left")} onChange={(e) => onSettingsChange("layout", e.target.value)} className={inputClass}>
            <option value="hero-left">Grand cadre début</option>
            <option value="hero-right">Grand cadre fin</option>
            <option value="staggered-3">Triptyque décalé</option>
          </select>
        </label>
        <label className={labelClass}>
          <span>Texte</span>
          <select value={String(settings.textPlacement || "overlay")} onChange={(e) => onSettingsChange("textPlacement", e.target.value)} className={inputClass}>
            <option value="overlay">Sur l'image</option>
            <option value="below">Sous l'image</option>
          </select>
        </label>
      </div>

      <div className="pt-2 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-700">Cadres ({tiles.length}/6)</span>
          <button
            type="button"
            onClick={addTile}
            disabled={tiles.length >= 6}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3 h-3" />
            <span>Ajouter</span>
          </button>
        </div>

        {tiles.map((tile, idx) => (
          <div key={tile.id || idx} className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800 tabular-nums">Cadre {String(idx + 1).padStart(2, "0")}</span>
              <button
                type="button"
                aria-label={`Supprimer le cadre ${idx + 1}`}
                onClick={() => removeTile(idx)}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <input type="text" placeholder="Sur-titre" value={tile.kicker || ""} onChange={(e) => updateTile(idx, { kicker: e.target.value })} className={inputClass} />
            <input type="text" placeholder="Titre" value={tile.title || ""} onChange={(e) => updateTile(idx, { title: e.target.value })} className={inputClass} />
            <input type="text" placeholder="Sous-titre (optionnel)" value={tile.subtitle || ""} onChange={(e) => updateTile(idx, { subtitle: e.target.value })} className={inputClass} />
            <input type="text" placeholder="URL image" value={tile.imageUrl || ""} onChange={(e) => updateTile(idx, { imageUrl: e.target.value })} className={inputClass} />
            <select value={tile.productId || ""} onChange={(e) => updateTile(idx, { productId: e.target.value || undefined })} className={inputClass}>
              <option value="">Lien libre (sans produit)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Action (Découvrir)" value={tile.ctaText || ""} onChange={(e) => updateTile(idx, { ctaText: e.target.value })} className={inputClass} />
              <input type="text" placeholder="Lien (#catalog)" value={tile.link || ""} onChange={(e) => updateTile(idx, { link: e.target.value })} className={inputClass} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
