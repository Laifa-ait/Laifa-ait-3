import React, { useRef, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useShop } from "../../context/ShopContext";
import { ChevronLeft, ChevronRight, LayoutGrid, GalleryHorizontal } from "lucide-react";
import { CategoryCard, CategoryCardData } from "./CategoryCard";
import { resolveCanonicalCategoryKey } from "../../utils/categoryCanonical";

export const NeoCategoryGrid: React.FC<{
  categories: CategoryCardData[];
  favoriteCategory: string | null;
}> = ({ categories, favoriteCategory }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { setActiveCategory } = useShop();
  const isRTL = i18n.dir() === "rtl" || i18n.language?.startsWith("ar");

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isGridMode, setIsGridMode] = useState(false);

  const canonicalFavorite = favoriteCategory
    ? resolveCanonicalCategoryKey(favoriteCategory)
    : null;

  const uniqueCategories = useMemo<CategoryCardData[]>(() => {
    const seen = new Set<string>();
    const result: CategoryCardData[] = [];
    for (const item of categories) {
      const canonicalKey = resolveCanonicalCategoryKey(item.key);
      if (!canonicalKey || seen.has(canonicalKey)) continue;
      seen.add(canonicalKey);
      result.push({
        ...item,
        key: canonicalKey,
      });
    }
    return result;
  }, [categories]);

  const handleManualScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollAmount = 480;
      const actualDirection = isRTL
        ? direction === "left"
          ? "right"
          : "left"
        : direction;

      scrollContainerRef.current.scrollBy({
        left: actualDirection === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const handleSelectCategory = useCallback(
    (categoryKey: string) => {
      const canonical = resolveCanonicalCategoryKey(categoryKey);
      setActiveCategory(canonical);
      navigate(`/shop?category=${encodeURIComponent(canonical)}`);
    },
    [setActiveCategory, navigate]
  );

  return (
    <section className="w-full max-w-[90rem] mx-auto px-3 sm:px-6 md:px-8 mb-5 sm:mb-8 pt-0.5 relative z-20">
      <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3.5 pb-2 border-b border-[#E5E9F0]">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="text-sm sm:text-lg font-display font-bold text-[#1F2937] tracking-tight truncate">
            {t("home.categories.explore_by")}
          </h2>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] whitespace-nowrap">
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {uniqueCategories.length} {t("home.categories.departments_unit")}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsGridMode((prev) => !prev)}
            className="px-2.5 py-1.5 rounded-lg border border-[#E5E9F0] hover:border-[#FECDD3] bg-white hover:bg-[#FFF1F3] text-[#1F2937] hover:text-[#D91E49] text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            {isGridMode ? (
              <>
                <GalleryHorizontal className="w-3.5 h-3.5 text-[#D91E49]" />
                <span>{t("home.categories.gallery_view")}</span>
              </>
            ) : (
              <>
                <LayoutGrid className="w-3.5 h-3.5 text-[#D91E49]" />
                <span>
                  {t("home.categories.see_all")} ({uniqueCategories.length})
                </span>
              </>
            )}
          </button>

          {!isGridMode && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleManualScroll("left")}
                className="w-8 h-8 rounded-lg border border-[#E5E9F0] hover:border-[#FECDD3] bg-white hover:bg-[#FFF1F3] flex items-center justify-center text-[#475569] hover:text-[#D91E49] active:scale-95 transition-colors duration-150 cursor-pointer"
                aria-label={t("home.categories.prev_departments")}
              >
                <ChevronLeft className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => handleManualScroll("right")}
                className="w-8 h-8 rounded-lg border border-[#E5E9F0] hover:border-[#FECDD3] bg-white hover:bg-[#FFF1F3] flex items-center justify-center text-[#475569] hover:text-[#D91E49] active:scale-95 transition-colors duration-150 cursor-pointer"
                aria-label={t("home.categories.next_departments")}
              >
                <ChevronRight className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
              </button>
            </div>
          )}
        </div>
      </div>

      {isGridMode ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 sm:gap-3">
          {uniqueCategories.map((card, index) => (
            <CategoryCard
              key={card.key}
              card={card}
              index={index}
              isGridMode={true}
              isFavorite={Boolean(canonicalFavorite && canonicalFavorite === card.key)}
              onSelect={handleSelectCategory}
            />
          ))}
        </div>
      ) : (
        <div className="relative group/carousel">
          <div
            ref={scrollContainerRef}
            className="flex flex-nowrap overflow-x-auto snap-x snap-mandatory gap-2 sm:gap-3 pb-2 pt-0.5 px-0.5 scrollbar-hide scroll-smooth touch-pan-x"
          >
            {uniqueCategories.map((card, index) => (
              <CategoryCard
                key={card.key}
                card={card}
                index={index}
                isGridMode={false}
                isFavorite={Boolean(canonicalFavorite && canonicalFavorite === card.key)}
                onSelect={handleSelectCategory}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
