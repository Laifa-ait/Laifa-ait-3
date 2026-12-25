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
    <div className="space-y-2.5 sm:space-y-3">
      {hasColors && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-[#64748B]">
              {t("product.details.nuances", { defaultValue: "Couleur" })} :
            </span>
            <span className="font-bold text-[#1F2937] capitalize">
              {selectedColor || product.colors![0]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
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
                : "#D1D8E3";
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
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border transition-colors cursor-pointer active:scale-95 ${
                    isSelected
                      ? "border-[#D91E49] bg-[#FFF1F3]"
                      : "border-[#E5E9F0] bg-white hover:border-[#D1D8E3]"
                  } ${outOfStock ? "opacity-40 cursor-not-allowed line-through" : ""}`}
                  aria-label={`${t("product.details.nuances", { defaultValue: "Couleur" })} ${c}`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-[#1F2937]/15 flex items-center justify-center relative shrink-0"
                    style={{ backgroundColor: colorHex }}
                  >
                    {isSelected && (
                      <Check
                        className={`w-2.5 h-2.5 stroke-[3] ${
                          isWhiteOrLight ? "text-[#1F2937]" : "text-white"
                        }`}
                      />
                    )}
                    {outOfStock && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="w-full h-[1.5px] bg-[#1F2937] rotate-45" />
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-semibold text-[#1F2937] capitalize">
                    {c}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasSizes && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#64748B]">
              {t("product.details.sizes", { defaultValue: "Taille" })}
              {selectedSize ? (
                <span className="ms-1 text-[#1F2937] font-bold">: {selectedSize}</span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="text-[11px] font-semibold text-[#475569] hover:text-[#D91E49] flex items-center gap-1 transition-colors cursor-pointer border-none bg-transparent"
            >
              <Ruler className="w-3 h-3" />
              <span className="underline underline-offset-2">
                {t("product.details.size_guide", { defaultValue: "Guide des tailles" })}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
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
                  className={`min-w-[38px] h-8 px-2.5 rounded-lg font-semibold text-[11px] transition-colors border cursor-pointer active:scale-95 ${
                    isSelected
                      ? "bg-[#D91E49] text-white border-[#D91E49]"
                      : "bg-white border-[#E5E9F0] text-[#1F2937] hover:border-[#FECDD3] hover:text-[#D91E49]"
                  } ${outOfStock ? "opacity-35 cursor-not-allowed bg-[#F0F2F6] line-through" : ""}`}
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
