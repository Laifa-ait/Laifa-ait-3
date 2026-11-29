import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useShopsDirectory } from "../../hooks/useShopsDirectory";
import { ShopsTopBar } from "../../components/ShopsDirectory/ShopsTopBar";
import { ShopsHeroBanner } from "../../components/ShopsDirectory/ShopsHeroBanner";
import { ShopsKpiStrip } from "../../components/ShopsDirectory/ShopsKpiStrip";
import { ShopsFilterBar } from "../../components/ShopsDirectory/ShopsFilterBar";
import { ShopsGrid } from "../../components/ShopsDirectory/ShopsGrid";

export const ShopsDirectory: React.FC = () => {
  const { i18n } = useTranslation();
  const isArabic = i18n.language === "ar" || i18n.language?.startsWith("ar");

  const {
    shops,
    filteredShops,
    liveKpis,
    isLoading,
    errorMessage,
    viewMode,
    setViewMode,
    likedShopIds,
    filters,
    setFilters,
    fetchShops,
    handleOpenShop,
    handleToggleLike,
    handleSortChange,
    handleResetFilters,
  } = useShopsDirectory(isArabic);

  const scrollToShops = () => {
    document.getElementById("nos-boutiques")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#F9F9FD] text-[#18152C] pb-20">
      <ShopsTopBar filters={filters} setFilters={setFilters} isArabic={isArabic} />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6 sm:space-y-7">
        <ShopsHeroBanner isArabic={isArabic} onExploreClick={scrollToShops} />

        <ShopsKpiStrip
          totalShops={shops.length}
          totalSales={liveKpis.totalSales}
          averageRating={liveKpis.averageRating}
          totalSearchesAndViews={liveKpis.totalSearchesAndViews}
          isArabic={isArabic}
        />

        <ShopsFilterBar
          filters={filters}
          setFilters={setFilters}
          viewMode={viewMode}
          setViewMode={setViewMode}
          isArabic={isArabic}
        />

        {errorMessage && !isLoading && shops.length === 0 && (
          <div className="bg-white border border-[#EFEFF6] rounded-2xl p-6 text-center space-y-3 shadow-sm">
            <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#18152C]">
              <AlertCircle className="w-4 h-4 text-[#EF4444]" />
              <span>{errorMessage}</span>
            </div>
            <div>
              <button
                type="button"
                onClick={fetchShops}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] text-white text-[13px] font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isArabic ? "إعادة المحاولة" : "Réessayer"}</span>
              </button>
            </div>
          </div>
        )}

        <ShopsGrid
          shops={filteredShops}
          isLoading={isLoading}
          sortBy={filters.sortBy}
          onSortChange={handleSortChange}
          viewMode={viewMode}
          likedShopIds={likedShopIds}
          onToggleLike={handleToggleLike}
          onResetFilters={handleResetFilters}
          onOpenShop={handleOpenShop}
        />
      </div>
    </div>
  );
};
