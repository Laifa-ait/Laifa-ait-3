import React, { useMemo, useState } from "react";
import { AlertTriangle, Plus, Trash2, Layers } from "lucide-react";
import { Product } from "../../../../../../domains/product/product.types";
import {
  classifyCatalogProductStatus,
  doesProductMatchCategoryFilter,
  isCatalogProductPubliclyActive,
} from "../../../../../../domains/seller/studioCatalogResolver";
import { StudioImagePicker } from "./StudioImagePicker";

interface CuratedCollectionsStepPanelProps {
  collections: Array<Record<string, unknown>>;
  products: Product[];
  selectedSubElement: string | null;
  inputClass: string;
  onAdd: () => void;
  onUpdate: (index: number, patch: Record<string, unknown>) => void;
  onDelete: (index: number) => void;
}

export const CuratedCollectionsStepPanel: React.FC<CuratedCollectionsStepPanelProps> = ({
  collections,
  products,
  selectedSubElement,
  inputClass,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const [visibleLimits, setVisibleLimits] = useState<Record<string, number>>({});
  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .filter(isCatalogProductPubliclyActive)
            .map((p) => (p.category || "").trim())
            .filter(Boolean)
        )
      ),
    [products]
  );

  const activeIdsSet = useMemo(
    () => new Set(products.filter(isCatalogProductPubliclyActive).map((p) => p.id)),
    [products]
  );

  return (
    <div className="space-y-3 bg-[var(--studio-surface-muted)] p-3 rounded-xl border border-[var(--studio-border)]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-[var(--studio-text)] flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[var(--studio-primary)]" />
          <span>Collections ({collections.length}/16)</span>
        </h3>
        <button
          type="button"
          disabled={collections.length >= 16}
          onClick={onAdd}
          className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary,#FFFFFF)] text-[11px] font-bold cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Ajouter</span>
        </button>
      </div>

      {collections.map((collection, index) => {
        const colKey = String(collection.id || index);
        const visibleLimit = visibleLimits[colKey] || 40;
        const ids = Array.isArray(collection.productIds) ? (collection.productIds as string[]) : [];
        const categoryFilter = typeof collection.categoryFilter === "string" ? collection.categoryFilter : "";
        const staleIds = ids.filter((id) => !activeIdsSet.has(id));
        const autoMatchesCount = categoryFilter
          ? products.filter((p) => isCatalogProductPubliclyActive(p) && doesProductMatchCategoryFilter(p, categoryFilter)).length
          : 0;
        const isHighlighted = selectedSubElement === `cat-${index}` || selectedSubElement === `collection-${index}`;

        return (
          <div
            key={colKey}
            className={`space-y-2.5 rounded-xl border p-3 transition-colors ${
              isHighlighted ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)]" : "border-[var(--studio-border)] bg-[var(--studio-surface)]"
            }`}
          >
            <div className="flex gap-2">
              <input
                aria-label={`Nom de la collection ${index + 1}`}
                value={String(collection.title || "")}
                onChange={(e) => onUpdate(index, { title: e.target.value })}
                placeholder="Nom de la collection"
                className={inputClass}
              />
              <button
                type="button"
                aria-label={`Supprimer la collection ${String(collection.title || index + 1)}`}
                onClick={() => onDelete(index)}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-[var(--studio-red-ink,#be123c)]/30 px-2 text-[var(--studio-red-ink,#be123c)] hover:bg-[var(--studio-hover)] cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <StudioImagePicker
              label={`Photo Collection #${index + 1}`}
              value={String(collection.imageUrl || "")}
              onChange={(newUrl) => onUpdate(index, { imageUrl: newUrl })}
              products={products}
              compact
            />
            <label className="block space-y-1 text-[11px] font-medium text-[var(--studio-text)]">
              <span>Mode d&apos;association</span>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdate(index, {
                    selectionMode: val ? "auto" : "manual",
                    categoryFilter: val || undefined,
                  });
                }}
                className={inputClass}
              >
                <option value="">Sélection manuelle ({ids.filter((id) => activeIdsSet.has(id)).length} actif(s))</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>Règle dynamique : rayon « {cat} »</option>
                ))}
                {categoryFilter && !categories.includes(categoryFilter) && (
                  <option value={categoryFilter}>Rayon obsolète : {categoryFilter} (0 actif)</option>
                )}
              </select>
            </label>

            {categoryFilter && autoMatchesCount === 0 && (
              <div className="px-2.5 py-1.5 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-amber-ink,#b45309)]/40 text-[10.5px] text-[var(--studio-amber-ink,#b45309)] flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>Aucun produit actif dans « {categoryFilter} ».</span>
              </div>
            )}

            {!categoryFilter && staleIds.length > 0 && (
              <div className="px-2.5 py-1.5 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-amber-ink,#b45309)]/40 text-[10.5px] text-[var(--studio-amber-ink,#b45309)] flex items-center justify-between gap-2">
                <span>{staleIds.length} référence(s) supprimée(s) ou inactive(s)</span>
                <button
                  type="button"
                  onClick={() => onUpdate(index, { productIds: ids.filter((id) => activeIdsSet.has(id)) })}
                  className="px-2 py-0.5 rounded bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)] text-[10px] font-bold cursor-pointer"
                >
                  Nettoyer
                </button>
              </div>
            )}

            {!categoryFilter && products.length > 0 && (
              <div className="max-h-32 space-y-1 overflow-auto rounded-lg bg-[var(--studio-surface-muted)] p-2 border border-[var(--studio-border)]">
                {products.slice(0, visibleLimit).map((product) => {
                  const meta = classifyCatalogProductStatus(product);
                  return (
                    <label
                      key={product.id}
                      className="flex items-center justify-between gap-2 text-[11px] text-[var(--studio-text)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={ids.includes(product.id)}
                          onChange={(e) =>
                            onUpdate(index, {
                              selectionMode: "manual",
                              productIds: e.target.checked
                                ? [...ids, product.id]
                                : ids.filter((id) => id !== product.id),
                            })
                          }
                          className="accent-[var(--studio-primary)] shrink-0"
                        />
                        <span className="truncate">{product.name}</span>
                      </span>
                      {!meta.isPubliclyVisible && (
                        <span className="text-[9.5px] font-semibold px-1 rounded bg-[var(--studio-surface)] border border-[var(--studio-amber-ink,#b45309)]/40 text-[var(--studio-amber-ink,#b45309)] shrink-0">
                          {meta.label}
                        </span>
                      )}
                    </label>
                  );
                })}
                {products.length > visibleLimit && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimits((prev) => ({ ...prev, [colKey]: (prev[colKey] || 40) + 40 }))}
                    className="w-full py-1 text-[10.5px] font-semibold text-[var(--studio-primary)] cursor-pointer"
                  >
                    + Voir {Math.min(40, products.length - visibleLimit)} autres
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
