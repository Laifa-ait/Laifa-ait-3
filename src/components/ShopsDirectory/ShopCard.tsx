import React, { useState, useEffect } from "react";
import {
  BadgeCheck,
  Heart,
  Star,
  ShoppingCart,
  Search,
  ArrowRight,
  Crown,
  Award,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ShopDirectoryItem } from "../../types/shopsDirectory";
import { getOptimizedImageUrl } from "../../utils/imageUtils";
import { ShopMonogramLogo } from "./ShopMonogramLogo";
import {
  LIGHT_COVER_THEMES,
  formatCompactMetric,
  getShopRankBadge,
} from "./shopCardUtils";

interface ShopCardProps {
  shop: ShopDirectoryItem;
  displayRank: number;
  isLiked: boolean;
  onToggleLike: (shop: ShopDirectoryItem, e: React.MouseEvent) => void;
  onOpenShop: (shop: ShopDirectoryItem) => void;
}

export const ShopCard: React.FC<ShopCardProps> = ({
  shop,
  displayRank,
  isLiked,
  onToggleLike,
  onOpenShop,
}) => {
  const { i18n } = useTranslation();
  const isArabic = i18n.language === "ar" || i18n.language?.startsWith("ar");
  const [bannerFailed, setBannerFailed] = useState<boolean>(false);

  useEffect(() => {
    setBannerFailed(false);
  }, [shop.bannerUrl]);

  const trimmedBanner = typeof shop.bannerUrl === "string" ? shop.bannerUrl.trim() : "";
  const showBannerImg = Boolean(trimmedBanner) && !bannerFailed;
  const resolvedBanner = showBannerImg ? getOptimizedImageUrl(trimmedBanner, 600) : "";

  const salesCount = shop.salesCount ?? 0;
  const searchCount = shop.searchCount ?? 0;
  const ratingVal = typeof shop.rating === "number" && shop.rating > 0 ? shop.rating : null;
  const reviewsCount = shop.reviewsCount ?? 0;
  const rankBadge = getShopRankBadge(displayRank);
  const themeIdx =
    Math.abs((shop.shopName || "O").charCodeAt(0) + displayRank) % LIGHT_COVER_THEMES.length;

  return (
    <article
      onClick={() => onOpenShop(shop)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenShop(shop);
        }
      }}
      className="group bg-white rounded-[22px] border border-[#EFEFF6] shadow-[0_6px_24px_rgba(24,21,44,0.05)] hover:shadow-[0_14px_34px_rgba(108,59,245,0.12)] hover:-translate-y-1 transition-all duration-200 overflow-hidden cursor-pointer flex flex-col justify-between"
    >
      <div>
        <div
          className={`relative h-28 sm:h-32 overflow-hidden bg-gradient-to-br ${LIGHT_COVER_THEMES[themeIdx]}`}
        >
          {showBannerImg ? (
            <img
              src={resolvedBanner}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -right-6 -top-8 w-32 h-32 rounded-full bg-white/55 blur-xl" />
              <div className="absolute left-1/3 bottom-0 w-40 h-20 rounded-full bg-white/40 blur-lg" />
              <div className="absolute right-6 bottom-3 flex items-center gap-1.5 opacity-60">
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
                <span className="w-10 h-2.5 rounded-full bg-white/80" />
              </div>
            </div>
          )}

          <div
            className={`absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1 ${rankBadge.classes}`}
          >
            {rankBadge.showCrown ? (
              <Crown className="w-3.5 h-3.5" />
            ) : displayRank <= 3 ? (
              <Award className="w-3.5 h-3.5" />
            ) : null}
            <span>{isArabic ? rankBadge.labelAr : rankBadge.labelFr}</span>
          </div>

          <button
            type="button"
            onClick={(e) => onToggleLike(shop, e)}
            aria-label={isArabic ? "متابعة المتجر" : "Suivre cette boutique"}
            className="absolute top-2.5 right-2.5 rtl:right-auto rtl:left-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-sm shadow-sm flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                isLiked
                  ? "fill-[#EC4899] text-[#EC4899]"
                  : "text-[#4A4566] hover:text-[#EC4899]"
              }`}
            />
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-0 pb-3">
          <div className="flex items-end gap-3 -mt-6 relative z-10">
            <ShopMonogramLogo
              logoUrl={shop.logoUrl}
              shopName={shop.shopName}
              size="md"
              shape="circle"
            />
            <div className="min-w-0 flex-1 pt-7">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15.5px] font-bold text-[#18152C] truncate group-hover:text-[#6C3BF5] transition-colors">
                  {shop.shopName || (isArabic ? "متجر أولمارت" : "Boutique Olmart")}
                </h3>
                {shop.isVerified && (
                  <BadgeCheck
                    className="w-4 h-4 text-[#2563EB] shrink-0"
                    aria-label={isArabic ? "بائع موثّق" : "Vendeur vérifié"}
                  />
                )}
              </div>
              <p className="text-[12.5px] text-[#6E6A85] truncate">
                {shop.category || (isArabic ? "متجر عام" : "Général")}
                {shop.wilaya ? ` · ${shop.wilaya}` : ""}
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-[12px]">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((starIndex) => {
                const filled = ratingVal !== null && starIndex <= Math.round(ratingVal);
                return (
                  <Star
                    key={starIndex}
                    className={`w-3.5 h-3.5 ${
                      filled
                        ? "fill-[#FFB800] text-[#FFB800]"
                        : "fill-[#ECEAF5] text-[#ECEAF5]"
                    }`}
                  />
                );
              })}
            </div>
            {ratingVal !== null ? (
              <span className="font-bold text-[#18152C] tabular-nums">
                {ratingVal.toFixed(1)}{" "}
                <span className="font-normal text-[#7D7896]">
                  ({reviewsCount} {isArabic ? "تقييم" : "avis"})
                </span>
              </span>
            ) : (
              <span className="text-[#7D7896]">
                {isArabic ? "متجر جديد" : "Nouvelle boutique"}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-t border-[#F2F1F8] flex items-center justify-between gap-2">
        <div className="flex items-center gap-3.5 tabular-nums min-w-0">
          <div className="flex items-center gap-1.5">
            <ShoppingCart className="w-4 h-4 text-[#16A34A] shrink-0" />
            <div className="leading-tight">
              <div className="text-[13px] font-bold text-[#18152C]">
                {formatCompactMetric(salesCount)}
              </div>
              <div className="text-[10.5px] text-[#7D7896]">
                {isArabic ? "مبيعات" : "Ventes"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Search className="w-4 h-4 text-[#6C3BF5] shrink-0" />
            <div className="leading-tight">
              <div className="text-[13px] font-bold text-[#18152C]">
                {formatCompactMetric(searchCount)}
              </div>
              <div className="text-[10.5px] text-[#7D7896]">
                {isArabic ? "بحث" : "Recherches"}
              </div>
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] group-hover:brightness-105 text-white px-3.5 py-2 text-[12.5px] font-semibold shadow-[0_6px_16px_rgba(108,59,245,0.24)] transition-all whitespace-nowrap shrink-0">
          <span>{isArabic ? "اكتشف" : "Découvrir"}</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
        </span>
      </div>
    </article>
  );
};
