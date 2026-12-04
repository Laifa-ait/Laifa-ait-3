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
    <div className="space-y-3.5">
      {/* Top Editorial Eyebrow: Brand + Live Availability */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          {brandName ? (
            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#63605B] truncate">
              {brandName}
            </span>
          ) : null}
          {brandName && product.condition ? (
            <span className="text-[#D4CEC3]">·</span>
          ) : null}
          {product.condition ? (
            <span className="text-[11px] font-semibold text-[#63605B]">
              {product.condition}
            </span>
          ) : null}
        </div>

        {/* Clean Inline Stock Signal (No Pill Soup) */}
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isOutOfStock
                ? "bg-[#8C8881]"
                : isLowStock
                ? "bg-[#9F1239]"
                : "bg-[#141414]"
            }`}
          />
          <span
            className={
              isOutOfStock
                ? "text-[#8C8881]"
                : isLowStock
                ? "text-[#9F1239] font-bold"
                : "text-[#141414]"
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

      {/* Product Title */}
      <div className="space-y-1.5">
        {bilingualMode ? (
          <div className="space-y-1.5">
            <h1
              className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold text-[#141414] tracking-tight leading-snug"
              dir="rtl"
            >
              {product.translations?.["ar"]?.name || product.name}
            </h1>
            <h2 className="text-sm font-medium text-[#63605B] leading-snug border-t border-[#E7E3DC] pt-1.5">
              {product.translations?.["fr"]?.name || product.name}
            </h2>
          </div>
        ) : (
          <h1 className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold text-[#141414] tracking-tight leading-snug">
            {productName}
          </h1>
        )}

        {/* Category Trail + Optional Bilingual Toggle */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {product.category ? (
            <div className="text-xs font-medium text-[#63605B] flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  navigate(`/shop?category=${encodeURIComponent(product.category!)}`)
                }
                className="hover:text-[#9F1239] transition-colors cursor-pointer bg-transparent border-none p-0 text-start"
              >
                {product.category}
              </button>
              {product.subcategory && (
                <>
                  <span className="text-[#C8C3BA]">/</span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/shop?category=${encodeURIComponent(
                          product.category!
                        )}&subcategory=${encodeURIComponent(product.subcategory!)}`
                      )
                    }
                    className="hover:text-[#9F1239] transition-colors cursor-pointer bg-transparent border-none p-0 text-start"
                  >
                    {product.subcategory}
                  </button>
                </>
              )}
              {subSub && (
                <>
                  <span className="text-[#C8C3BA]">/</span>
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
                    className="text-[#141414] font-semibold hover:text-[#9F1239] transition-colors cursor-pointer bg-transparent border-none p-0 text-start"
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
              className={`px-2.5 py-1 text-[11px] font-semibold transition-all rounded-lg cursor-pointer flex items-center gap-1.5 border shrink-0 ${
                bilingualMode
                  ? "bg-[#141414] text-white border-[#141414]"
                  : "bg-[#FAF8F5] border-[#E7E3DC] text-[#63605B] hover:text-[#141414] hover:border-[#141414]/30"
              }`}
              aria-label="Mode bilingue"
            >
              <Globe className="w-3 h-3" />
              <span>{t("product.details.bilingual", { defaultValue: "AR / FR" })}</span>
            </button>
          )}
        </div>
      </div>

      {/* Real Rating Row (Only if genuine reviews exist) */}
      {hasReviews && (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i <= Math.round(Number(product.stats?.averageRating || 0))
                    ? "fill-[#C89B3C] text-[#C89B3C]"
                    : "fill-[#E7E3DC] text-[#E7E3DC]"
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-[#141414] tabular-nums">
            {Number(product.stats?.averageRating || 0).toFixed(1)}
          </span>
          <span className="text-xs font-medium text-[#63605B] tabular-nums">
            ({product.stats?.reviewCount}{" "}
            {t("product.reviews_count", { defaultValue: "avis" })})
          </span>
        </div>
      )}

      {/* High-Impact Price Block */}
      <div className="pt-2 pb-1 border-t border-[#F0EDE7]">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="text-3xl sm:text-[2.25rem] font-black text-[#141414] tabular-nums tracking-tight leading-none">
              {formatPrice(currentPrice)}
            </span>
            {originalPrice && (
              <span className="text-sm sm:text-base text-[#8C8881] line-through tabular-nums font-medium">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>

          {discountPercent && discountPercent > 0 && savingsAmount ? (
            <span className="text-xs font-bold text-[#9F1239] tabular-nums">
              -{discountPercent}% · {t("product.details.save_amount", { defaultValue: "Économisez" })}{" "}
              {formatPrice(savingsAmount)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
