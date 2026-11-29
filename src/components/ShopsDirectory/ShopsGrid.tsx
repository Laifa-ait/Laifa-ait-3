import React from "react";
import {
  Store,
  Flame,
  Trophy,
  Eye,
  Star,
  SearchX,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { ShopDirectoryItem, ShopSortOption } from "../../types/shopsDirectory";
import { ShopCard } from "./ShopCard";

interface ShopsGridProps {
  shops: ShopDirectoryItem[];
  isLoading: boolean;
  sortBy: ShopSortOption;
  onSortChange: (sort: ShopSortOption) => void;
  viewMode: "grid" | "list";
  likedShopIds: Set<string>;
  onToggleLike: (shop: ShopDirectoryItem, e: React.MouseEvent) => void;
  onResetFilters: () => void;
  onOpenShop: (shop: ShopDirectoryItem) => void;
}

const SORT_TABS: ReadonlyArray<{
  value: ShopSortOption;
  labelFr: string;
  labelAr: string;
  Icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}> = [
  { value: "popular", labelFr: "Tendances", labelAr: "الأكثر رواجاً", Icon: Flame, iconColor: "text-[#F97316]" },
  { value: "sales", labelFr: "Top ventes", labelAr: "الأكثر مبيعاً", Icon: Trophy, iconColor: "text-[#16A34A]" },
  { value: "searched", labelFr: "Plus recherchés", labelAr: "الأكثر بحثاً", Icon: Eye, iconColor: "text-[#6C3BF5]" },
  { value: "rating", labelFr: "Les mieux notés", labelAr: "الأعلى تقييماً", Icon: Star, iconColor: "text-[#F59E0B]" },
];

export const ShopsGrid: React.FC<ShopsGridProps> = ({
  shops,
  isLoading,
  sortBy,
  onSortChange,
  viewMode,
  likedShopIds,
  onToggleLike,
  onResetFilters,
  onOpenShop,
}) => {
  const { i18n } = useTranslation();
  const isArabic = i18n.language === "ar" || i18n.language?.startsWith("ar");

  return (
    <section id="nos-boutiques" className="space-y-5 scroll-mt-20">
      {/* En-tête Nos Boutiques + Onglets de classement */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EFEAFF] text-[#6C3BF5] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-[#18152C]">
            {isArabic ? "متاجرنا" : "Nos Boutiques"}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label={isArabic ? "ترتيب المتاجر" : "Trier les boutiques"}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
        >
          {SORT_TABS.map(({ value, labelFr, labelAr, Icon, iconColor }) => {
            const isActive = sortBy === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSortChange(value)}
                className={`px-3.5 py-2 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] text-white shadow-[0_6px_16px_rgba(108,59,245,0.28)]"
                    : "bg-white text-[#4A4566] border border-[#ECEAF6] hover:border-[#D4CEEE]"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-white" : iconColor}`} />
                <span>{isArabic ? labelAr : labelFr}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chargement */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-[22px] border border-[#EFEFF6] overflow-hidden animate-pulse"
            >
              <div className="h-28 bg-[#F2EFFA]" />
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-3 -mt-9">
                  <div className="w-14 h-14 rounded-full bg-[#E5E0F5] ring-4 ring-white shrink-0" />
                  <div className="space-y-2 flex-1 pt-5">
                    <div className="h-4 bg-[#EAE6F7] rounded w-2/3" />
                    <div className="h-3 bg-[#F1EEF9] rounded w-1/2" />
                  </div>
                </div>
                <div className="h-3 bg-[#F1EEF9] rounded w-1/3" />
                <div className="pt-3 border-t border-[#F4F3FA] flex justify-between items-center">
                  <div className="h-5 bg-[#F1EEF9] rounded w-28" />
                  <div className="h-8 bg-[#EAE6F7] rounded-full w-24" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : shops.length === 0 ? (
        <div className="bg-white rounded-[24px] border border-[#EFEFF6] py-14 px-6 text-center space-y-3 shadow-[0_4px_20px_rgba(24,21,44,0.03)]">
          <div className="w-14 h-14 rounded-2xl bg-[#F4F0FF] text-[#6C3BF5] flex items-center justify-center mx-auto">
            <SearchX className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-[16px] font-bold text-[#18152C]">
              {isArabic ? "لم يتم العثور على أي متجر" : "Aucune boutique trouvée"}
            </h3>
            <p className="text-[13.5px] text-[#6E6A85]">
              {isArabic
                ? "جرّب تعديل البحث أو إعادة ضبط الفلاتر لعرض جميع المتاجر."
                : "Essayez de modifier votre recherche ou de réinitialiser les filtres."}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-1 inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] text-white text-[13px] font-semibold shadow-[0_8px_18px_rgba(108,59,245,0.28)] cursor-pointer"
          >
            {isArabic ? "عرض جميع المتاجر" : "Afficher toutes les boutiques"}
          </button>
        </div>
      ) : (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
              : "grid grid-cols-1 md:grid-cols-2 gap-4"
          }
        >
          {shops.map((shop, idx) => (
            <ShopCard
              key={shop.id || shop.sellerId}
              shop={shop}
              displayRank={idx + 1}
              isLiked={likedShopIds.has(shop.sellerId || shop.id)}
              onToggleLike={onToggleLike}
              onOpenShop={onOpenShop}
            />
          ))}
        </div>
      )}
    </section>
  );
};
