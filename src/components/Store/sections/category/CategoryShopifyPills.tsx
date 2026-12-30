import React from "react";
import { Camera, ChevronRight } from "lucide-react";
import {
  CategoryItem, CategoryCardSize, CategoryImagePosition,
  CategoryImageFit, CategoryDeviceViewport,
} from "../../../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import { getLucideCategoryIcon } from "../../../../pages/Seller/StoreBuilder/constants/categoryCanvaOptions";
import {
  resolveCategoryPhoto, resolveCategoryImageClasses, handleCategoryImageError,
} from "./categoryImageHelper";
import { resolveCategoryGridCols } from "./categoryResponsiveHelper";
import {
  DEFAULT_CATEGORY_DESIGN, resolveCategoryCardSurfaceStyle, type ResolvedCategoryDesign,
} from "./categoryStyleUtils";

interface CategoryShopifyPillsProps {
  categories: CategoryItem[];
  cardRadius: string;
  pillShowImage: boolean;
  columnsDesktop?: number;
  columnsTablet?: number;
  columnsMobile?: number;
  previewViewport?: CategoryDeviceViewport;
  showTitle?: boolean;
  showBadge: boolean;
  showItemCount: boolean;
  gapClass: string;
  hoverImgClass?: string;
  hoverCardClass: string;
  cardSize?: CategoryCardSize;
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

export const CategoryShopifyPills: React.FC<CategoryShopifyPillsProps> = ({
  categories, pillShowImage, columnsDesktop = 3, columnsTablet = 2, columnsMobile = 1,
  previewViewport = "desktop", showTitle = true, showBadge, showItemCount, gapClass,
  hoverImgClass = "", hoverCardClass, cardSize = "balanced", cardSkin = "editorial",
  imagePosition = "center", imageFit = "cover", textColor, primaryColor,
  design = DEFAULT_CATEGORY_DESIGN, isEditable, selectedSectionId, selectedSubElement,
  sectionId, getCountLabel, onCardClick, onEditItem,
}) => {
  const d = design;
  const resolvedText = textColor || d.cardTextColor;
  const resolvedAccent = primaryColor || d.accentColor;
  const isDarkSkin = cardSkin === "dark-glass" || d.isDarkSurface;
  const isMobileSim = previewViewport === "mobile";

  const gridColsClass = resolveCategoryGridCols(
    columnsDesktop, columnsMobile, cardSize, previewViewport, columnsTablet, "pills", categories.length
  );
  const thumbDimClass = isMobileSim
    ? cardSize === "compact"
      ? "w-9 h-9"
      : cardSize === "large"
      ? "w-13 h-13"
      : "w-11 h-11"
    : cardSize === "compact"
    ? "w-10 h-10 @[768px]:w-11 @[768px]:h-11"
    : cardSize === "large"
    ? "w-12 h-12 @[768px]:w-14 @[768px]:h-14"
    : "w-10 h-10 @[768px]:w-12 @[768px]:h-12";

  const cardSurfaceStyle = resolveCategoryCardSurfaceStyle(d);
  const framedClass =
    cardSkin === "borderless"
      ? "border-0 shadow-none bg-transparent"
      : cardSkin === "framed"
      ? "border-2 ring-1 ring-slate-900/10 shadow-xs"
      : "border";
  const hideChevronOnNarrowMultiCol = !isMobileSim && columnsDesktop >= 3;

  return (
    <div className={`grid ${gridColsClass} ${gapClass}`} data-category-model="pills">
      {categories.map((cat, idx) => {
        const IconComp = getLucideCategoryIcon(cat.iconName);
        const photoUrl = resolveCategoryPhoto(cat, idx);
        const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
        const countText = getCountLabel(cat);
        const idxLabel = String(idx + 1).padStart(2, "0");
        const isCardSelected = isEditable && selectedSectionId === sectionId && selectedSubElement === `category-items:${idx}`;
        const hasCount = showItemCount && Boolean(countText);
        const hasBadge = showBadge && Boolean(cat.badge);

        return (
          <article
            key={cat.id || idx}
            onClick={(e) => onCardClick(cat, idx, e)}
            style={{ ...cardSurfaceStyle, color: resolvedText }}
            className={`group relative col-span-1 flex items-center gap-2.5 @[768px]:gap-3 p-2 @[768px]:p-2.5 pe-3 rounded-2xl ${framedClass} transition-all duration-200 ease-out cursor-pointer select-none min-w-0 ${hoverCardClass} ${
              isCardSelected ? "ring-2 ring-[#2563EB] ring-offset-1" : ""
            }`}
          >
            <div className="relative shrink-0">
              {pillShowImage ? (
                <div className={`${thumbDimClass} rounded-xl overflow-hidden bg-slate-100`}>
                  <img
                    src={photoUrl} alt={cat.name} referrerPolicy="no-referrer"
                    onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }}
                    className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-300 ease-out ${hoverImgClass}`}
                  />
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: isDarkSkin ? "rgba(255,255,255,0.1)" : "#F1F5F9",
                    color: resolvedAccent,
                  }}
                  className={`${thumbDimClass} rounded-xl flex items-center justify-center transition-colors`}
                >
                  <IconComp className="w-4 h-4 @[768px]:w-5 @[768px]:h-5" />
                </div>
              )}

              {isEditable && (
                <button
                  type="button" onClick={(e) => onEditItem(idx, e)}
                  className={`absolute -top-1 -end-1 z-20 w-5 h-5 rounded-full bg-white/95 text-slate-700 border border-slate-200/90 shadow-xs flex items-center justify-center cursor-pointer transition-opacity duration-150 ${
                    isCardSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                  title="Modifier ce rayon"
                >
                  <Camera className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            <div className="flex-1 min-w-0">
              {showTitle ? (
                <>
                  <h3
                    className={`font-semibold ${cardSize === "large" ? "text-sm @[768px]:text-base" : "text-xs @[768px]:text-sm"} tracking-tight leading-snug truncate`}
                    style={{ color: resolvedText }}
                  >
                    {cat.name}
                  </h3>
                  {(hasCount || hasBadge) && (
                    <div style={{ color: d.mutedTextColor }} className="flex items-center gap-1.5 mt-0.5 text-[11px] font-normal tabular-nums truncate">
                      {hasCount && <span className="truncate">{countText}</span>}
                      {hasCount && hasBadge && <span aria-hidden="true" className="opacity-50 shrink-0">·</span>}
                      {hasBadge && <span className="font-medium truncate" style={{ color: cat.badgeColor || resolvedAccent }}>{cat.badge}</span>}
                    </div>
                  )}
                </>
              ) : (
                <span style={{ color: d.mutedTextColor }} className="text-xs font-medium tabular-nums block truncate">
                  {cat.badge || countText || idxLabel}
                </span>
              )}
            </div>

            <ChevronRight
              aria-hidden="true"
              style={{ color: d.mutedTextColor }}
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 ${hideChevronOnNarrowMultiCol ? "hidden @[560px]:block" : ""}`}
            />
          </article>
        );
      })}
    </div>
  );
};
