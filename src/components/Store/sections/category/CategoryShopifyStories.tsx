import React from "react";
import { Camera } from "lucide-react";
import {
  CategoryItem, CategoryCardSize, CategoryImagePosition,
  CategoryImageFit, CategoryDeviceViewport,
} from "../../../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import {
  resolveCategoryPhoto, resolveCategoryImageClasses, handleCategoryImageError,
} from "./categoryImageHelper";
import { resolveCategoryGridCols } from "./categoryResponsiveHelper";
import {
  DEFAULT_CATEGORY_DESIGN, resolveCategoryCardSurfaceStyle, type ResolvedCategoryDesign,
} from "./categoryStyleUtils";

interface CategoryShopifyStoriesProps {
  categories: CategoryItem[];
  bubbleSize: string;
  bubbleRing: string;
  columnsDesktop: number;
  columnsTablet?: number;
  columnsMobile: number;
  cardSize?: CategoryCardSize;
  previewViewport?: CategoryDeviceViewport;
  gapClass: string;
  hoverImgClass?: string;
  hoverCardClass?: string;
  showTitle?: boolean;
  showBadge: boolean;
  showItemCount: boolean;
  cardSkin?: string;
  imagePosition?: CategoryImagePosition;
  imageFit?: CategoryImageFit;
  textColor?: string;
  primaryColor?: string;
  design?: ResolvedCategoryDesign;
  isEditable?: boolean;
  selectedSectionId?: string | null;
  selectedSubElement?: string | null;
  sectionId: string;
  getCountLabel: (cat: CategoryItem) => string;
  onCardClick: (cat: CategoryItem, idx: number, e: React.MouseEvent) => void;
  onEditItem: (idx: number, e: React.MouseEvent) => void;
}

export const CategoryShopifyStories: React.FC<CategoryShopifyStoriesProps> = ({
  categories, bubbleSize, bubbleRing, columnsDesktop, columnsTablet, columnsMobile,
  cardSize = "balanced", previewViewport = "desktop", gapClass, hoverImgClass = "",
  hoverCardClass = "", showTitle = true, showBadge, showItemCount, cardSkin = "editorial",
  imagePosition = "center", imageFit = "cover", textColor, primaryColor,
  design = DEFAULT_CATEGORY_DESIGN, isEditable, selectedSectionId, selectedSubElement,
  sectionId, getCountLabel, onCardClick, onEditItem,
}) => {
  const d = design;
  const resolvedText = textColor || d.cardTextColor;
  const resolvedAccent = primaryColor || d.accentColor;
  const effectiveScale =
    cardSize === "compact" || bubbleSize === "sm"
      ? "compact"
      : cardSize === "large" || bubbleSize === "lg"
      ? "large"
      : "balanced";

  const isMobile = previewViewport === "mobile";
  const isBorderless = cardSkin === "borderless";
  const isDarkSkin = !isBorderless && (cardSkin === "dark-glass" || (cardSkin !== "editorial" && cardSkin !== "framed" && cardSkin !== "soft-tint" && d.isDarkSurface));
  const circleMaxWidthClass = isMobile
    ? effectiveScale === "compact" ? "max-w-[84px]" : effectiveScale === "large" ? "max-w-[120px]" : "max-w-[100px]"
    : effectiveScale === "compact" ? "max-w-[96px]" : effectiveScale === "large" ? "max-w-[156px]" : "max-w-[124px]";

  const effectiveRing = isBorderless ? "none" : bubbleRing;
  const ringWrapperStyle: React.CSSProperties | undefined =
    effectiveRing === "none"
      ? undefined
      : effectiveRing === "solid"
      ? { padding: "2px", border: `2px solid ${resolvedAccent}` }
      : {
          padding: "3px",
          backgroundImage: `linear-gradient(135deg, ${d.accentColor}, ${d.badgeBgColor})`,
        };

  const hasBoxedSurface = !isBorderless && (isDarkSkin || cardSkin === "framed" || cardSkin === "soft-tint");
  const cardSurfaceStyle = hasBoxedSurface
    ? resolveCategoryCardSurfaceStyle(d)
    : undefined;

  const responsiveCols = resolveCategoryGridCols(
    columnsDesktop, columnsMobile, cardSize, previewViewport, columnsTablet, "bubbles", categories.length
  );

  return (
    <div className={`grid ${responsiveCols} ${gapClass} py-1`} data-category-model="bubbles">
      {categories.map((cat, idx) => {
        const photoUrl = resolveCategoryPhoto(cat, idx);
        const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
        const countText = getCountLabel(cat);
        const isCardSelected = isEditable && selectedSectionId === sectionId && selectedSubElement === `category-items:${idx}`;

        return (
          <article
            key={cat.id || idx}
            onClick={(e) => onCardClick(cat, idx, e)}
            data-card-skin={cardSkin}
            style={cardSurfaceStyle}
            className={`group relative col-span-1 flex flex-col items-center text-center cursor-pointer select-none transition-all duration-200 ease-out rounded-2xl ${
              hasBoxedSurface ? `${cardSkin === "framed" ? "border-2" : "border"} p-3 @[768px]:p-4` : "bg-transparent border-0 p-1.5 @[768px]:p-2"
            } ${hoverCardClass} ${isCardSelected ? "ring-2 ring-[#2563EB] ring-offset-1" : ""}`}
          >
            <div className={`relative w-full ${circleMaxWidthClass} aspect-square mx-auto shrink-0`}>
              <div
                data-testid="category-bubble-ring"
                data-ring-mode={effectiveRing}
                style={ringWrapperStyle}
                className="w-full h-full rounded-full transition-all duration-200 ease-out"
              >
                <div className={`w-full h-full rounded-full overflow-hidden bg-slate-100 ${effectiveRing === "gradient" ? "ring-2 ring-white" : ""}`}>
                  <img
                    src={photoUrl} alt={cat.name} referrerPolicy="no-referrer"
                    onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }}
                    className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-300 ease-out ${hoverImgClass}`}
                  />
                </div>
              </div>

              {isEditable && (
                <button
                  type="button" onClick={(e) => onEditItem(idx, e)}
                  className={`absolute top-0.5 end-0.5 z-20 w-6 h-6 rounded-full bg-white/95 text-slate-700 border border-slate-200/90 shadow-xs flex items-center justify-center cursor-pointer transition-opacity duration-150 ${
                    isCardSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                  title="Modifier ce rayon"
                >
                  <Camera className="w-3 h-3" />
                </button>
              )}
            </div>

            {(showTitle || (showBadge && Boolean(cat.badge)) || (showItemCount && Boolean(countText))) && (
              <div className="mt-2.5 w-full flex flex-col items-center gap-0.5 px-1">
                {showBadge && cat.badge && (
                  <span className="text-[10px] font-medium tracking-wide truncate max-w-full" style={{ color: cat.badgeColor || resolvedAccent }}>
                    {cat.badge}
                  </span>
                )}

                {showTitle && (
                  <h3
                    className={`font-semibold ${effectiveScale === "large" ? "text-sm @[768px]:text-base" : "text-xs @[768px]:text-sm"} tracking-tight leading-snug line-clamp-1`}
                    style={{ color: resolvedText }}
                  >
                    {cat.name}
                  </h3>
                )}

                {showItemCount && countText && (
                  <span style={{ color: d.mutedTextColor }} className="text-[11px] font-normal tabular-nums line-clamp-1">
                    {countText}
                  </span>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};
