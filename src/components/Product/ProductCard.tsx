import React from "react";
import { Heart, Scale, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useComparatorStore } from "../../store/useComparatorStore";
import { Product } from "../../domains/product/product.types";
import { formatPrice } from "../../utils/format";
import { getCategoryTranslation, getTranslatedField } from "../../utils/translations";
import { extractProductImageUrl, getFallbackSubImage } from "../../utils/imageUtils";

interface ProductCardProps {
  product: Product;
  index?: number;
  onClick?: (product: Product) => void;
  isFeatured?: boolean;
  variant?: "default" | "premium_immersive" | "flash_sale";
  sectionStyle?: string;
  styleVariant?: "clean" | "premium" | "immersive" | "glass" | "dark" | string;
  isFlashSale?: boolean;
}

export const ProductCard = React.memo(
  ({
    product,
    index: _index,
    onClick,
    isFeatured: _isFeatured = false,
    variant = "default",
    sectionStyle,
    styleVariant = "clean",
    isFlashSale: isFlashSaleProp,
  }: ProductCardProps) => {
    const { t, i18n } = useTranslation();
    const { wishlist, toggleWishlist } = useCart();
    const navigate = useNavigate();
    const lang = i18n.language;
    const isProductFlashActive = isFlashSaleProp || false;

    const {
      products: comparedProducts,
      addProduct: addToCompare,
      removeProduct: removeFromCompare,
    } = useComparatorStore();
    const isCompared = comparedProducts.some((p) => p.id === product.id);

    const defaultClick = (prod: Product) => {
      if (onClick) onClick(prod);
      else navigate(`/product/${prod.id}`);
    };

    const currentPrice = isProductFlashActive
      ? product.flashPrice || 0
      : product.promoPrice || product.price || 0;

    const hasDiscount =
      (product.promoPrice && product.promoPrice < (product.price || 0)) ||
      (isProductFlashActive && product.flashPrice && product.flashPrice < (product.price || 0)) ||
      (product.originalPrice && product.originalPrice > currentPrice);

    const originalPrice = product.originalPrice || product.price || 0;
    const discountPercent =
      hasDiscount && originalPrice > 0
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;

    const isPremium = variant === "premium_immersive" || styleVariant === "premium";
    const isImmersive = styleVariant === "immersive";
    const isGlass = styleVariant === "glass";
    const isDark = styleVariant === "dark";
    const isElevated = styleVariant === "elevated";

    const getContainerStyles = () => {
      if (isGlass) {
        return "bg-white/92 backdrop-blur-md border border-[#E5E2DC] shadow-xs hover:shadow-md";
      }
      if (isPremium) {
        return "bg-white border-2 border-[#9F1239] shadow-xs hover:shadow-md hover:-translate-y-0.5";
      }
      if (isImmersive) {
        return "bg-white border-2 border-[#141414] shadow-xs hover:shadow-md hover:-translate-y-0.5";
      }
      if (isElevated) {
        return "bg-white border border-[#E5E2DC] shadow-xs hover:shadow-md hover:-translate-y-0.5";
      }
      if (isDark) {
        return "bg-[#141414] border border-[#262626] text-white";
      }
      return "bg-white border border-[#E5E2DC] hover:border-[#CFCAC0] shadow-[0_2px_8px_rgba(20,20,20,0.035)] hover:shadow-[0_12px_24px_rgba(20,20,20,0.08)] hover:-translate-y-0.5";
    };

    const translatedName = getTranslatedField(product, "name", lang);
    const translatedCategory = product.category
      ? getCategoryTranslation(product.category, t)
      : product.sellerName || "Olmart";
    const fallbackImg = getFallbackSubImage(
      `${translatedName} ${product.subcategory || product.subCategory || ""} ${product.category || ""}`
    );
    const primaryImageSrc = extractProductImageUrl(product as unknown as Record<string, unknown>);

    return (
      <div
        className={`group flex flex-col overflow-hidden rounded-xl sm:rounded-2xl transition-all duration-200 cursor-pointer h-full relative ${getContainerStyles()} ${sectionStyle || ""}`}
        onClick={() => defaultClick(product)}
      >
        <div className="relative aspect-square w-full overflow-hidden bg-[#F1EFEA]">
          <img
            src={primaryImageSrc || fallbackImg}
            alt={translatedName}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              const stage = target.dataset.fallbackApplied;
              if (!stage) {
                target.dataset.fallbackApplied = "1";
                target.src = fallbackImg;
              } else if (stage === "1") {
                target.dataset.fallbackApplied = "2";
                target.src = "/images/placeholders/product.svg";
              }
            }}
          />

          <div className="absolute top-2 start-2 z-20 flex flex-col items-start gap-1 pointer-events-none">
            {hasDiscount && discountPercent > 0 && (
              <span className="flex items-center gap-1 bg-[#9F1239] text-white font-mono tabular-nums font-bold text-[10px] px-1.5 py-0.5 rounded-md shadow-xs">
                -{discountPercent}%
              </span>
            )}
            {product.isSponsored && !hasDiscount && (
              <span className="bg-[#141414]/85 backdrop-blur-sm text-[#FDA4AF] font-sans font-semibold text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-md">
                {t("home.sponsored.badge")}
              </span>
            )}
            {product.energyClass && (
              <span className="bg-[#141414]/90 text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shadow-xs border border-white/15">
                {product.energyClass}
              </span>
            )}
          </div>

          <div className="absolute top-2 end-2 z-20 flex flex-col gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              type="button"
              aria-label={
                wishlist.includes(product.id)
                  ? t("product.remove_from_wishlist")
                  : t("product.add_to_wishlist")
              }
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(product.id);
              }}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 hover:bg-[#F7F6F4] backdrop-blur-sm flex items-center justify-center text-[#141414] hover:scale-105 active:scale-95 transition-all shadow-xs cursor-pointer border border-[#E5E2DC]"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  wishlist.includes(product.id) ? "fill-[#9F1239] text-[#9F1239]" : "stroke-[2]"
                }`}
              />
            </button>
            <button
              type="button"
              aria-label={
                isCompared ? t("product.remove_from_compare") : t("product.add_to_compare")
              }
              onClick={(e) => {
                e.stopPropagation();
                if (isCompared) removeFromCompare(product.id);
                else addToCompare(product);
              }}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full backdrop-blur-sm flex items-center justify-center shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer border ${
                isCompared
                  ? "bg-[#9F1239] text-white border-transparent"
                  : "bg-white/95 text-[#141414] hover:bg-[#F7F6F4] border-[#E5E2DC]"
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          className={`p-2.5 sm:p-3 flex flex-col flex-1 justify-between gap-1.5 ${
            isDark ? "bg-[#141414]" : "bg-white"
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex items-center justify-between gap-1">
              <span
                className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider truncate ${
                  isDark ? "text-[#D6D3D1]" : "text-[#78716C]"
                }`}
              >
                {translatedCategory}
              </span>
              {Number(product.rating || 0) > 0 && (
                <div
                  className={`flex items-center gap-0.5 text-[10px] font-mono tabular-nums font-bold shrink-0 ${
                    isDark ? "text-white" : "text-[#141414]"
                  }`}
                >
                  <Star className="w-2.5 h-2.5 fill-[#9F1239] text-[#9F1239]" />
                  <span>{Number(product.rating).toFixed(1)}</span>
                </div>
              )}
            </div>

            <h3
              className={`font-sans font-semibold text-xs sm:text-[13px] leading-snug line-clamp-2 transition-colors ${
                isDark
                  ? "text-white group-hover:text-[#FDA4AF]"
                  : "text-[#141414] group-hover:text-[#9F1239]"
              }`}
            >
              {translatedName}
            </h3>
          </div>

          <div
            className={`pt-1.5 border-t flex items-baseline justify-between gap-1.5 mt-auto ${
              isDark ? "border-[#262626]" : "border-[#F1EFEA]"
            }`}
          >
            <div className="flex flex-wrap items-baseline gap-1 min-w-0">
              <span
                className={`font-sans font-extrabold text-[13px] sm:text-sm tracking-tight tabular-nums ${
                  isDark ? "text-white" : "text-[#141414]"
                }`}
              >
                {formatPrice(currentPrice)}
              </span>
              {hasDiscount && (
                <span className="font-sans text-[10px] text-[#78716C] line-through tabular-nums">
                  {formatPrice(originalPrice)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
);
