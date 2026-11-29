import React from "react";
import { ArrowRight, Star, MapPin, Truck, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Product } from "../../domains/product/product.types";
import { formatPrice } from "../../utils/format";
import { getOptimizedImageUrl } from "../../utils/imageUtils";

interface SearchProductCardProps {
  product: Product;
  query: string;
  onSelect: (productId: string, name: string) => void;
}

export const SearchProductCard: React.FC<SearchProductCardProps> = ({
  product,
  query,
  onSelect,
}) => {
  const { t } = useTranslation();
  const name = product.name || "";
  const price = product.promoPrice || product.price || 0;
  const originalPrice =
    product.originalPrice || (product.promoPrice ? product.price : null);
  const discountPercent =
    originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  const highlightMatch = (text: string, q?: string) => {
    const safeText = String(text || "");
    const safeQ = String(q || "").trim();
    if (!safeQ) return safeText;
    const parts = safeText.split(
      new RegExp(`(${safeQ.replace(/[.+*?^${}()|[\]\\]/g, "\\$&")})`, "gi")
    );
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === safeQ.toLowerCase() ? (
            <mark
              key={i}
              className="text-[#9F1239] bg-[#FFF1F2] font-bold px-0.5 rounded"
            >
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  const isOutOfStock = product.stock !== undefined && product.stock <= 0;
  const isLowStock =
    product.stock !== undefined && product.stock > 0 && product.stock <= 3;

  return (
    <button
      type="button"
      onClick={() => onSelect(product.id, name)}
      className="w-full text-start p-2.5 sm:p-3 hover:bg-[#FAF9F7] border border-[#E5E2DC] hover:border-[#CFCAC0] flex items-center gap-3 group transition-colors duration-200 rounded-2xl outline-none bg-white cursor-pointer relative overflow-hidden"
    >
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#F7F6F4] overflow-hidden shrink-0 border border-[#E5E2DC] relative">
        <img
          loading="lazy"
          src={getOptimizedImageUrl(product.image, 300)}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {discountPercent > 0 && (
          <span className="absolute top-1 start-1 bg-[#9F1239] text-white text-[9.5px] font-mono tabular-nums font-bold px-1.5 py-0.5 rounded-md shadow-xs">
            -{discountPercent}%
          </span>
        )}
        {isOutOfStock && (
          <span className="absolute inset-0 bg-[#141414]/75 text-white text-[10px] font-bold flex items-center justify-center text-center p-1">
            {t("out_of_stock", "Épuisé")}
          </span>
        )}
      </div>

      <div className="flex flex-col text-start overflow-hidden min-w-0 flex-1 py-0.5">
        <div className="flex items-center gap-1.5 text-[10.5px] text-[#78716C] font-semibold">
          <span className="uppercase tracking-wider text-[#57534E] font-bold truncate max-w-[140px]">
            {t(product.category, product.category)}
          </span>
          {product.wilaya && (
            <span className="flex items-center gap-0.5 text-[#78716C] shrink-0">
              <MapPin className="w-3 h-3 text-[#A8A29E]" />
              <span>W.{product.wilaya}</span>
            </span>
          )}
        </div>

        <h4 className="font-bold text-[13px] sm:text-[14px] text-[#141414] group-hover:text-[#9F1239] transition-colors line-clamp-1 sm:line-clamp-2 leading-snug mt-0.5">
          {highlightMatch(name, query)}
        </h4>

        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className="text-sm sm:text-base font-extrabold text-[#141414] tracking-tight tabular-nums">
            {formatPrice(price)}
          </span>
          {originalPrice && originalPrice > price && (
            <span className="text-xs text-[#78716C] line-through font-medium tabular-nums">
              {formatPrice(originalPrice)}
            </span>
          )}
          {product.rating ? (
            <span className="flex items-center gap-0.5 text-[#141414] font-mono tabular-nums font-bold text-xs ms-auto">
              <Star className="w-3 h-3 fill-[#9F1239] text-[#9F1239]" />
              <span>{product.rating.toFixed(1)}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10.5px] text-[#57534E] font-semibold ms-auto">
              <CheckCircle2 className="w-3 h-3 text-[#9F1239]" />
              <span>{t("verified", "Vérifié")}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-1 text-[10.5px] text-[#78716C]">
          <span className="flex items-center gap-1 text-[#57534E] font-medium">
            <Truck className="w-3 h-3 text-[#9F1239]" />
            <span>Livraison 69 wilayas</span>
          </span>
          {isLowStock && (
            <span className="text-[#9F1239] font-bold">
              · Plus que {product.stock}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0 p-1.5 rounded-full bg-[#F7F6F4] group-hover:bg-[#9F1239] text-[#141414] group-hover:text-white transition-colors">
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
      </div>
    </button>
  );
};
