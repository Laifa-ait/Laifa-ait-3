import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PublicSponsoredProductDTO } from "../../types/sponsoredCampaign";
import { getOptimizedImageUrl } from "../../utils/imageUtils";
import { formatPrice } from "../../utils/format";
import { getCategoryTranslation, getTranslatedField } from "../../utils/translations";

interface SponsoredProductCardProps {
  item: PublicSponsoredProductDTO;
  onImpression?: (item: PublicSponsoredProductDTO) => void;
  onClick?: (item: PublicSponsoredProductDTO) => void;
}

export const SponsoredProductCard: React.FC<SponsoredProductCardProps> = ({
  item,
  onImpression,
  onClick,
}) => {
  const { t, i18n } = useTranslation();
  const cardRef = useRef<HTMLAnchorElement>(null);
  const impressionSentRef = useRef(false);
  const { product } = item;
  const lang = i18n.language || "fr";

  useEffect(() => {
    const el = cardRef.current;
    if (!el || impressionSentRef.current || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !impressionSentRef.current) {
            impressionSentRef.current = true;
            onImpression?.(item);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [item, onImpression]);

  const discountPercent =
    product.promoPrice && product.price > product.promoPrice
      ? Math.round(((product.price - product.promoPrice) / product.price) * 100)
      : 0;

  const cleanLang = lang.split("-")[0] as "fr" | "ar" | "en";
  const productTranslations = (
    product as unknown as { translations?: Record<string, { name?: string }> }
  ).translations;
  const translatedName =
    productTranslations?.[cleanLang]?.name ||
    getTranslatedField(product as unknown as Parameters<typeof getTranslatedField>[0], "name", lang) ||
    product.name;
  const translatedCategory = getCategoryTranslation(product.category || "", t);

  return (
    <Link
      ref={cardRef}
      to={`/product/${product.id}`}
      onClick={() => onClick?.(item)}
      className="group flex flex-col bg-white rounded-xl sm:rounded-2xl border border-[#E5E9F0] hover:border-[#D1D8E3] overflow-hidden shadow-[0_1px_3px_rgba(31,41,55,0.05)] hover:shadow-[0_8px_20px_rgba(31,41,55,0.07)] hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49]"
    >
      <div className="relative aspect-square bg-[#F0F2F6] overflow-hidden">
        {product.image ? (
          <img
            src={getOptimizedImageUrl(product.image, 400)}
            alt={translatedName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#64748B] text-xs">
            {t("common.no_image")}
          </div>
        )}

        <div className="absolute top-2 start-2 flex flex-col gap-1 items-start pointer-events-none">
          <span className="inline-flex items-center text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-white/95 backdrop-blur-xs text-[#D91E49] border border-[#FECDD3]">
            {t("home.sponsored.badge")}
          </span>
          {discountPercent > 0 && (
            <span className="text-[10px] font-mono tabular-nums font-bold px-1.5 py-0.5 rounded-md bg-[#D91E49] text-white shadow-xs">
              -{discountPercent}%
            </span>
          )}
        </div>
      </div>

      <div className="p-2 sm:p-2.5 flex flex-col flex-1 justify-between gap-1.5">
        <div className="space-y-0.5">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[10px] font-medium text-[#64748B] truncate">
              {translatedCategory}
            </p>
            {typeof product.rating === "number" && product.rating > 0 && (
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#1F2937] font-mono tabular-nums shrink-0">
                <Star className="w-2.5 h-2.5 fill-[#D91E49] text-[#D91E49]" />
                {product.rating.toFixed(1)}
              </span>
            )}
          </div>
          <h3 className="font-medium text-xs sm:text-[13px] leading-snug text-[#1F2937] line-clamp-2 group-hover:text-[#D91E49] transition-colors">
            {translatedName}
          </h3>
        </div>

        <div className="mt-auto pt-1.5 flex flex-wrap items-baseline gap-1.5 border-t border-[#F0F2F6]">
          <span className="font-bold text-[13px] sm:text-sm text-[#1F2937] font-mono tabular-nums">
            {formatPrice(product.promoPrice || product.price)}
          </span>
          {product.promoPrice && product.promoPrice < product.price && (
            <span className="text-[10px] text-[#64748B] line-through font-mono tabular-nums">
              {formatPrice(product.price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};
