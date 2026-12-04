import React from "react";
import { useTranslation } from "react-i18next";
import { Check, Ruler } from "lucide-react";
import { Product } from "../../../domains/product/product.types";
import { PRODUCT_COLORS } from "../../../constants";

export interface ProductVariantsStudsProps {
  product: Product;
  selectedColor: string | null;
  selectedSize: string | null;
  onSelectColor: (c: string) => void;
  onSelectSize: (s: string) => void;
  isColorOutOfStock: (c: string) => boolean;
  isSizeOutOfStock: (s: string) => boolean;
  onOpenSizeGuide: () => void;
}

export const ProductVariantsStuds: React.FC<ProductVariantsStudsProps> = ({
  product,
  selectedColor,
  selectedSize,
  onSelectColor,
  onSelectSize,
  isColorOutOfStock,
  isSizeOutOfStock,
  onOpenSizeGuide,
}) => {
  const { t } = useTranslation();

  const hasColors = Boolean(product.colors && product.colors.length > 0);
  const hasSizes = Boolean(product.sizes && product.sizes.length > 0);

  if (!hasColors && !hasSizes) return null;

  return (
    <div className="space-y-4">
      {/* Color Selector */}
      {hasColors && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-[#63605B]">
              {t("product.details.nuances", { defaultValue: "Couleur" })} :
            </span>
            <span className="font-bold text-[#141414] capitalize">
              {selectedColor || product.colors![0]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {product.colors!.map((c: string) => {
              const matchingColor = PRODUCT_COLORS.find(
                (pc) => pc.name.toLowerCase().trim() === c.toLowerCase().trim()
              );
              const isHex = /^#([0-9A-F]{3}){1,2}$/i.test(c);
              const isRgb = /^rgb/i.test(c);
              const colorHex = matchingColor
                ? matchingColor.hex
                : isHex || isRgb
                ? c
                : "#D4CEC3";
              const isWhiteOrLight = [
                "#ffffff",
                "#f5f5f4",
                "#faf8f5",
                "#fde68a",
                "#facc15",
                "#f3ccde",
                "#e7e3dc",
              ].includes(colorHex.toLowerCase());
              const isSelected =
                selectedColor?.trim().toLowerCase() === c.trim().toLowerCase();
              const outOfStock = isColorOutOfStock(c);

              return (
                <button
                  key={c}
                  type="button"
                  disabled={outOfStock && !isSelected}
                  onClick={() => onSelectColor(c)}
                  title={c}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                    isSelected
                      ? "border-[#141414] bg-[#FAF8F5] shadow-2xs"
                      : "border-[#E7E3DC] bg-white hover:border-[#141414]/40"
                  } ${outOfStock ? "opacity-40 cursor-not-allowed line-through" : ""}`}
                  aria-label={`${t("product.details.nuances", { defaultValue: "Couleur" })} ${c}`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-black/15 flex items-center justify-center relative shrink-0"
                    style={{ backgroundColor: colorHex }}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3 h-3 stroke-[3] ${
                          isWhiteOrLight ? "text-[#141414]" : "text-white"
                        }`}
                      />
                    )}
                    {outOfStock && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="w-full h-[1.5px] bg-[#141414] rotate-45" />
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-semibold text-[#141414] capitalize">
                    {c}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size Selector */}
      {hasSizes && (
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-[#63605B]">
              {t("product.details.sizes", { defaultValue: "Taille" })}
              {selectedSize ? (
                <span className="ms-1.5 text-[#141414]">: {selectedSize}</span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="text-xs font-semibold text-[#63605B] hover:text-[#9F1239] flex items-center gap-1 transition-colors cursor-pointer border-none bg-transparent"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span className="underline underline-offset-2">
                {t("product.details.size_guide", { defaultValue: "Guide des tailles" })}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {product.sizes!.map((s: string) => {
              const isSelected =
                selectedSize?.trim().toLowerCase() === s.trim().toLowerCase();
              const outOfStock = isSizeOutOfStock(s);

              return (
                <button
                  key={s}
                  type="button"
                  disabled={outOfStock && !isSelected}
                  onClick={() => onSelectSize(s)}
                  className={`min-w-[48px] h-10 px-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border cursor-pointer active:scale-95 ${
                    isSelected
                      ? "bg-[#141414] text-white border-[#141414] shadow-xs"
                      : "bg-white border-[#E7E3DC] text-[#141414] hover:border-[#141414]/50"
                  } ${outOfStock ? "opacity-35 cursor-not-allowed bg-[#FAF8F5] line-through" : ""}`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
