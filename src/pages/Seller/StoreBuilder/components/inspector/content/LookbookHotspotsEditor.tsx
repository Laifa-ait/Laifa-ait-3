import React, { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { LookbookHotspotItem } from "../../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../../domains/product/product.types";

interface LookbookHotspotsEditorProps {
  sectionId?: string;
  settings: Record<string, unknown>;
  products: Product[];
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  inputClass: string;
  labelClass: string;
}

export const LookbookHotspotsEditor: React.FC<LookbookHotspotsEditorProps> = ({
  sectionId,
  settings,
  products,
  onSettingsChange,
  inputClass,
  labelClass,
}) => {
  const hotspots = useMemo<LookbookHotspotItem[]>(
    () => (Array.isArray(settings.hotspots) ? (settings.hotspots as LookbookHotspotItem[]) : []),
    [settings.hotspots]
  );
  const [selectedPinIdx, setSelectedPinIdx] = useState(0);

  useEffect(() => {
    const onPinClick = (event: Event) => {
      const detail = (event as CustomEvent<{ sectionId?: string; hotspotIndex?: number; x?: number; y?: number }>).detail;
      if (!detail || !sectionId || detail.sectionId !== sectionId) return;
      if (typeof detail.x !== "number" || typeof detail.y !== "number") return;
      const idx = typeof detail.hotspotIndex === "number" ? detail.hotspotIndex : selectedPinIdx;
      if (!hotspots[idx]) return;
      const next = hotspots.map((spot, i) => (i === idx ? { ...spot, x: detail.x as number, y: detail.y as number } : spot));
      onSettingsChange("hotspots", next);
      setSelectedPinIdx(idx);
    };
    window.addEventListener("studio:lookbook-pin-click", onPinClick);
    return () => window.removeEventListener("studio:lookbook-pin-click", onPinClick);
  }, [hotspots, onSettingsChange, sectionId, selectedPinIdx]);

  const updateHotspot = (idx: number, patch: Partial<LookbookHotspotItem>) => {
    const next = hotspots.map((spot, i) => (i === idx ? { ...spot, ...patch } : spot));
    onSettingsChange("hotspots", next);
  };

  const addHotspot = () => {
    if (hotspots.length >= 12) return;
    const next: LookbookHotspotItem[] = [
      ...hotspots,
      { id: `hs_${Date.now()}`, x: 50, y: 50, label: `Pièce ${hotspots.length + 1}`, link: "#catalog" },
    ];
    onSettingsChange("hotspots", next);
    setSelectedPinIdx(next.length - 1);
  };

  const removeHotspot = (idx: number) => {
    const next = hotspots.filter((_, i) => i !== idx);
    onSettingsChange("hotspots", next);
    setSelectedPinIdx(Math.max(0, idx - 1));
  };

  return (
    <div className="space-y-3" data-testid="lookbook-hotspots-editor">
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
      <label className={labelClass}>
        <span>Image principale (URL)</span>
        <input type="text" value={String(settings.imageUrl || "")} onChange={(e) => onSettingsChange("imageUrl", e.target.value)} placeholder="/images/studio/fashion.jpg" className={inputClass} />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className={labelClass}>
          <span>Mise en page</span>
          <select value={String(settings.layout || "split-side")} onChange={(e) => onSettingsChange("layout", e.target.value)} className={inputClass}>
            <option value="split-side">Côte à côte</option>
            <option value="overlay-card">Carte sur photo</option>
          </select>
        </label>
        <label className={labelClass}>
          <span>Ratio photo</span>
          <select value={String(settings.aspectRatio || "16/10")} onChange={(e) => onSettingsChange("aspectRatio", e.target.value)} className={inputClass}>
            <option value="16/10">16:10</option>
            <option value="16/9">16:9</option>
            <option value="4/5">4:5</option>
            <option value="1/1">1:1</option>
          </select>
        </label>
      </div>

      <label className={labelClass}>
        <span>Position photo</span>
        <select value={String(settings.imageSide || "start")} onChange={(e) => onSettingsChange("imageSide", e.target.value)} className={inputClass}>
          <option value="start">Début de ligne</option>
          <option value="end">Fin de ligne</option>
        </select>
      </label>

      <div className="pt-2 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-700">Repères ({hotspots.length}/12)</span>
          <button
            type="button"
            onClick={addHotspot}
            disabled={hotspots.length >= 12}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3 h-3" />
            <span>Ajouter</span>
          </button>
        </div>

        <p className="text-[10px] text-slate-500">Astuce : cliquez directement sur l'image dans l'aperçu pour déplacer le repère actif.</p>

        {hotspots.map((spot, idx) => (
          <div
            key={spot.id || idx}
            onClick={() => setSelectedPinIdx(idx)}
            className={`p-2.5 rounded-lg border space-y-2 cursor-pointer ${
              selectedPinIdx === idx ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800 tabular-nums">Repère {String(idx + 1).padStart(2, "0")}</span>
              <button
                type="button"
                aria-label={`Supprimer le repère ${idx + 1}`}
                onClick={(e) => { e.stopPropagation(); removeHotspot(idx); }}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <select
              value={spot.productId || ""}
              onChange={(e) => {
                const prod = products.find((p) => p.id === e.target.value);
                updateHotspot(idx, {
                  productId: e.target.value || undefined,
                  label: prod ? prod.name : spot.label,
                });
              }}
              className={inputClass}
            >
              <option value="">Lien libre (sans produit)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <input type="text" placeholder="Libellé" value={spot.label || ""} onChange={(e) => updateHotspot(idx, { label: e.target.value })} className={inputClass} />
            {!spot.productId && (
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Prix affiché" value={spot.price || ""} onChange={(e) => updateHotspot(idx, { price: e.target.value })} className={inputClass} />
                <input type="text" placeholder="Lien (#catalog)" value={spot.link || ""} onChange={(e) => updateHotspot(idx, { link: e.target.value })} className={inputClass} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600">
              <label className="space-y-0.5">
                <span className="tabular-nums">Horizontal : {Math.round(spot.x)}%</span>
                <input type="range" min={6} max={94} value={Math.round(spot.x)} onChange={(e) => updateHotspot(idx, { x: Number(e.target.value) })} className="w-full" />
              </label>
              <label className="space-y-0.5">
                <span className="tabular-nums">Vertical : {Math.round(spot.y)}%</span>
                <input type="range" min={6} max={94} value={Math.round(spot.y)} onChange={(e) => updateHotspot(idx, { y: Number(e.target.value) })} className="w-full" />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
