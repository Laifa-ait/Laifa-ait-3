import React from "react";
import { useNavigate } from "react-router-dom";
import { Star, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Product } from "../../../domains/product/product.types";
import { Shop } from "../../../domains/seller/shop.types";
import { formatPrice } from "../../../utils/format";

export interface ProductHeaderBentoProps {
  product: Product;
  shop?: Shop | null;
  currentPrice: number;
  bilingualMode: boolean;
  onToggleBilingualMode: () => void;
  currentLang: string;
  isOutOfStock?: boolean;
}

export const ProductHeaderBento: React.FC<ProductHeaderBentoProps> = ({
  product,
  shop,
  currentPrice,
  bilingualMode,
  onToggleBilingualMode,
  currentLang,
  isOutOfStock = false,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const subSub = product.subSubCategory || product.subsubcategory;
  const productName =
    currentLang === "fr"
      ? product.name || product.translations?.["fr"]?.name || ""
      : product.translations?.[currentLang]?.name || product.name;
  const brandName = product.brand || shop?.shopName || "";

  const originalPrice =
    product.price && product.price > currentPrice ? product.price : null;
  const discountPercent = originalPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : null;
  const savingsAmount = originalPrice ? originalPrice - currentPrice : null;

  const hasReviews = Boolean(
    product.stats?.reviewCount && product.stats.reviewCount > 0
  );
  const stockCount = typeof product.stock === "number" ? product.stock : null;
  const isLowStock = !isOutOfStock && stockCount !== null && stockCount > 0 && stockCount <= 5;
  const hasArabicTranslation = Boolean(
    product.translations?.["ar"]?.name &&
      product.translations?.["ar"]?.name !== product.name
  );

  return (
    <div className="space-y-2 sm:space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 min-w-0">
          {brandName ? (
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">
              {brandName}
            </span>
          ) : null}
          {brandName && product.condition ? (
            <span aria-hidden="true" className="text-[#D1D8E3]">·</span>
          ) : null}
          {product.condition ? (
            <span className="text-[10px] sm:text-[11px] font-medium text-[#64748B]">
              {product.condition}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isOutOfStock
                ? "bg-[#64748B]"
                : isLowStock
                ? "bg-[#D91E49]"
                : "bg-[#047857]"
            }`}
          />
          <span
            className={
              isOutOfStock
                ? "text-[#64748B]"
                : isLowStock
                ? "text-[#D91E49]"
                : "text-[#047857]"
            }
          >
            {isOutOfStock
              ? t("out_of_stock", { defaultValue: "Rupture de stock" })
              : isLowStock
              ? t("product.details.low_stock", {
                  count: stockCount,
                  defaultValue: `Plus que ${stockCount} en stock`,
                })
              : `${t("product.details.in_stock", { defaultValue: "En stock" })} · ${t(
                  "product.details.fast_shipping",
                  { defaultValue: "Expédition 24–48h" }
                )}`}
          </span>
        </div>
      </div>

      <div className="space-y-1">
        {bilingualMode ? (
          <div className="space-y-1">
            <h1
              className="text-base sm:text-xl lg:text-2xl font-display font-bold text-[#1F2937] tracking-tight leading-snug"
              dir="rtl"
            >
              {product.translations?.["ar"]?.name || product.name}
            </h1>
            <h2 className="text-xs sm:text-sm font-medium text-[#475569] leading-snug border-t border-[#E5E9F0] pt-1">
              {product.translations?.["fr"]?.name || product.name}
            </h2>
          </div>
        ) : (
          <h1 className="text-base sm:text-xl lg:text-2xl font-display font-bold text-[#1F2937] tracking-tight leading-snug">
            {productName}
          </h1>
        )}

        <div className="flex items-center justify-between gap-2">
          {product.category ? (
            <div className="text-[11px] sm:text-xs font-medium text-[#64748B] flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  navigate(`/shop?category=${encodeURIComponent(product.category!)}`)
                }
                className="hover:text-[#D91E49] transition-colors cursor-pointer bg-transparent border-none p-0 text-start"
              >
                {product.category}
              </button>
              {product.subcategory && (
                <>
                  <span className="text-[#D1D8E3]">/</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/shop?category=${encodeURIComponent(
                          product.category!
                        )}&subcategory=${encodeURIComponent(product.subcategory!)}`
                      )
                    }
                    className="hover:text-[#D91E49] transition-colors cursor-pointer bg-transparent border-none p-0 text-start"
                  >
                    {product.subcategory}
                  </button>
                </>
              )}
              {subSub && (
                <>
                  <span className="text-[#D1D8E3]">/</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/shop?category=${encodeURIComponent(
                          product.category!
                        )}&subcategory=${encodeURIComponent(
                          product.subcategory || ""
                        )}&subsubcategory=${encodeURIComponent(subSub)}`
                      )
                    }
                    className="text-[#1F2937] font-semibold hover:text-[#D91E49] transition-colors cursor-pointer bg-transparent border-none p-0 text-start"
                  >
                    {subSub}
                  </button>
                </>
              )}
            </div>
          ) : (
            <div />
          )}

          {hasArabicTranslation && (
            <button
              type="button"
              onClick={onToggleBilingualMode}
              className={`px-2 py-0.5 text-[10px] font-semibold transition-colors rounded-md cursor-pointer flex items-center gap-1 border shrink-0 ${
                bilingualMode
                  ? "bg-[#D91E49] text-white border-[#D91E49]"
                  : "bg-[#F0F2F6] border-[#E5E9F0] text-[#475569] hover:text-[#D91E49] hover:border-[#FECDD3]"
              }`}
              aria-label="Mode bilingue"
            >
              <Globe className="w-3 h-3" />
              <span>{t("product.details.bilingual", { defaultValue: "AR / FR" })}</span>
            </button>
          )}
        </div>
      </div>

      {hasReviews && (
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${
                  i <= Math.round(Number(product.stats?.averageRating || 0))
                    ? "fill-[#D91E49] text-[#D91E49]"
                    : "fill-[#E5E9F0] text-[#E5E9F0]"
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-bold font-mono text-[#1F2937] tabular-nums">
            {Number(product.stats?.averageRating || 0).toFixed(1)}
          </span>
          <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
            ({product.stats?.reviewCount}{" "}
            {t("product.reviews_count", { defaultValue: "avis" })})
          </span>
        </div>
      )}

      <div className="pt-2 pb-0.5 border-t border-[#E5E9F0]">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-xl sm:text-2xl lg:text-[1.75rem] font-mono font-bold text-[#1F2937] tabular-nums tracking-tight leading-none">
              {formatPrice(currentPrice)}
            </span>
            {originalPrice && (
              <span className="text-xs sm:text-sm font-mono text-[#64748B] line-through tabular-nums">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>

          {discountPercent && discountPercent > 0 && savingsAmount ? (
            <span className="text-[11px] font-semibold font-mono text-[#D91E49] tabular-nums">
              -{discountPercent}% · {t("product.details.save_amount", { defaultValue: "Économisez" })}{" "}
              {formatPrice(savingsAmount)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
