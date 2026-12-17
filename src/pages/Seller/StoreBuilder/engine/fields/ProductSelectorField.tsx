import React, { useMemo, useState } from "react";
import { Check, Package, Search, X } from "lucide-react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import {
  formatProductPriceDzd,
  resolveProductReferences,
} from "../adapters/product.adapter";

export interface ProductSelectorFieldProps {
  label?: string;
  value?: string[];
  onChange: (nextIds: string[]) => void;
  maxSelection?: number;
}

export const ProductSelectorField: React.FC<ProductSelectorFieldProps> = ({
  label = "Produits sélectionnés",
  value = [],
  onChange,
  maxSelection = 12,
}) => {
  const { products } = usePuckStoreRuntime();
  const [query, setQuery] = useState("");
  const selectedIds = useMemo(
    () => (Array.isArray(value) ? value.filter((id) => typeof id === "string") : []),
    [value]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const resolvedSelected = useMemo(
    () => resolveProductReferences(products, selectedIds),
    [products, selectedIds]
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 30);
    return products
      .filter(
        (p) =>
          (p.name || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [products, query]);

  const toggleProduct = (productId: string) => {
    if (selectedSet.has(productId)) {
      onChange(selectedIds.filter((id) => id !== productId));
      return;
    }
    if (selectedIds.length >= maxSelection) return;
    onChange([...selectedIds, productId]);
  };

  return (
    <div className="space-y-2 text-start">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-slate-700">
          {label} ({selectedIds.length}/{maxSelection})
        </span>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            Tout vider
          </button>
        )}
      </div>

      {resolvedSelected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {resolvedSelected.map((ref) => (
            <span
              key={ref.id}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                ref.isMissing
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              <span className="max-w-[140px] truncate">
                {ref.product ? ref.product.name : `Introuvable (${ref.id})`}
              </span>
              <button
                type="button"
                onClick={() => toggleProduct(ref.id)}
                className="text-slate-400 hover:text-slate-800 cursor-pointer"
                aria-label="Retirer ce produit"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher dans votre catalogue..."
          className="w-full h-8 ps-8 pe-2.5 rounded-md border border-slate-200 bg-white text-[11.5px] text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
      </div>

      {products.length === 0 ? (
        <div className="p-3 rounded-lg border border-dashed border-slate-200 text-center space-y-1">
          <Package className="w-4 h-4 text-slate-400 mx-auto" />
          <p className="text-[11px] text-slate-500">
            Aucun produit actif dans le catalogue de votre boutique.
          </p>
        </div>
      ) : (
        <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100 bg-white">
          {filteredProducts.map((product) => {
            const checked = selectedSet.has(product.id);
            const disabled = !checked && selectedIds.length >= maxSelection;
            return (
              <button
                key={product.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleProduct(product.id)}
                className={`w-full flex items-center gap-2 p-2 text-start transition-colors cursor-pointer disabled:opacity-45 ${
                  checked ? "bg-[#EEF4FF]" : "hover:bg-slate-50"
                }`}
              >
                <div className="w-8 h-8 rounded bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                  {product.image && (
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-medium text-slate-800 truncate">
                    {product.name}
                  </p>
                  <p className="text-[10.5px] text-slate-500 tabular-nums">
                    {formatProductPriceDzd(product.promoPrice ?? product.price)}
                  </p>
                </div>
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                    checked
                      ? "bg-[#005BD3] border-[#005BD3] text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {checked && <Check className="w-3 h-3" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
