import React from "react";
import { Heart, Scale, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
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
    const lang = i18n.language;
    const isProductFlashActive = isFlashSaleProp || false;

    const {
      products: comparedProducts,
      addProduct: addToCompare,
      removeProduct: removeFromCompare,
    } = useComparatorStore();
    const isCompared = comparedProducts.some((p) => p.id === product.id);

    const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (onClick) {
        e.preventDefault();
        onClick(product);
      }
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
    const isElevated = styleVariant === "elevated";

    const getContainerStyles = () => {
      if (isPremium) {
        return "bg-white border border-[#FECDD3] hover:border-[#D91E49]/60 shadow-[0_1px_3px_rgba(31,41,55,0.05)] hover:shadow-[0_8px_20px_rgba(31,41,55,0.08)] hover:-translate-y-0.5";
      }
      if (isElevated) {
        return "bg-white border border-[#E5E9F0] hover:border-[#D1D8E3] shadow-[0_2px_8px_rgba(31,41,55,0.06)] hover:shadow-[0_8px_20px_rgba(31,41,55,0.08)] hover:-translate-y-0.5";
      }
      return "bg-white border border-[#E5E9F0] hover:border-[#D1D8E3] shadow-[0_1px_3px_rgba(31,41,55,0.05)] hover:shadow-[0_8px_20px_rgba(31,41,55,0.07)] hover:-translate-y-0.5";
    };

    const translatedName = getTranslatedField(product, "name", lang);
    const translatedCategory = product.category
      ? getCategoryTranslation(product.category, t)
      : product.sellerName || "Olmart";
    const fallbackImg = getFallbackSubImage(
      `${translatedName} ${product.subcategory || product.subCategory || ""} ${product.category || ""}`
    );
    const primaryImageSrc = extractProductImageUrl(product as unknown as Record<string, unknown>);
    const isWishlisted = wishlist.includes(product.id);

    return (
      <article
        className={`group flex flex-col overflow-hidden rounded-xl sm:rounded-2xl transition-all duration-200 h-full relative ${getContainerStyles()} ${sectionStyle || ""}`}
      >
        <div className="relative aspect-square w-full overflow-hidden bg-[#F0F2F6]">
          <Link
            to={`/product/${product.id}`}
            onClick={handleLinkClick}
            aria-label={translatedName}
            className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D91E49]"
          >
            <img
              src={primaryImageSrc || fallbackImg}
              alt={translatedName}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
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
          </Link>

          <div className="absolute top-2 start-2 z-20 flex flex-col items-start gap-1 pointer-events-none">
            {hasDiscount && discountPercent > 0 && (
              <span className="inline-flex items-center bg-[#D91E49] text-white font-mono tabular-nums font-bold text-[10px] px-1.5 py-0.5 rounded-md shadow-xs">
                -{discountPercent}%
              </span>
            )}
            {product.isSponsored && !hasDiscount && (
              <span className="bg-white/95 backdrop-blur-xs text-[#D91E49] border border-[#FECDD3] font-sans font-semibold text-[9px] px-1.5 py-0.5 rounded-md">
                {t("home.sponsored.badge")}
              </span>
            )}
            {product.energyClass && (
              <span className="bg-[#1F2937] text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded-md">
                {product.energyClass}
              </span>
            )}
          </div>

          <div className="absolute top-2 end-2 z-20 flex flex-col gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150">
            <button
              type="button"
              aria-label={
                isWishlisted
                  ? t("product.remove_from_wishlist")
                  : t("product.add_to_wishlist")
              }
              onClick={() => toggleWishlist(product.id)}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-white/95 hover:bg-[#FFF1F3] backdrop-blur-xs flex items-center justify-center text-[#475569] hover:text-[#D91E49] active:scale-95 transition-colors shadow-xs cursor-pointer border border-[#E5E9F0] hover:border-[#FECDD3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49]"
            >
              <Heart
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                  isWishlisted ? "fill-[#D91E49] text-[#D91E49]" : "stroke-[2]"
                }`}
              />
            </button>
            <button
              type="button"
              aria-label={
                isCompared ? t("product.remove_from_compare") : t("product.add_to_compare")
              }
              onClick={() => {
                if (isCompared) removeFromCompare(product.id);
                else addToCompare(product);
              }}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg backdrop-blur-xs flex items-center justify-center shadow-xs active:scale-95 transition-colors cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49] ${
                isCompared
                  ? "bg-[#D91E49] text-white border-[#D91E49]"
                  : "bg-white/95 text-[#475569] hover:text-[#D91E49] hover:bg-[#FFF1F3] border-[#E5E9F0] hover:border-[#FECDD3]"
              }`}
            >
              <Scale className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>

        <Link
          to={`/product/${product.id}`}
          onClick={handleLinkClick}
          className="p-2 sm:p-2.5 flex flex-col flex-1 justify-between gap-1.5 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D91E49]"
        >
          <div className="space-y-0.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-medium text-[#64748B] truncate">
                {translatedCategory}
              </span>
              {Number(product.rating || 0) > 0 && (
                <div className="flex items-center gap-0.5 text-[10px] font-mono tabular-nums font-bold text-[#1F2937] shrink-0">
                  <Star className="w-2.5 h-2.5 fill-[#D91E49] text-[#D91E49]" />
                  <span>{Number(product.rating).toFixed(1)}</span>
                </div>
              )}
            </div>

            <h3 className="font-sans font-medium text-xs sm:text-[13px] leading-snug line-clamp-2 text-[#1F2937] group-hover:text-[#D91E49] transition-colors">
              {translatedName}
            </h3>
          </div>

          <div className="pt-1.5 border-t border-[#F0F2F6] flex flex-wrap items-baseline gap-1.5 mt-auto">
            <span className="font-mono font-bold text-[13px] sm:text-sm tracking-tight tabular-nums text-[#1F2937]">
              {formatPrice(currentPrice)}
            </span>
            {hasDiscount && (
              <span className="font-mono text-[10px] text-[#64748B] line-through tabular-nums">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>
        </Link>
      </article>
    );
  }
);
