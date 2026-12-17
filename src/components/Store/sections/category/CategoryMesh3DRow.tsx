import React, { RefObject } from "react";
import { ArrowUpRight, Camera } from "lucide-react";
import {
  CategoryItem, CategoryCardSize, CategoryImagePosition,
  CategoryImageFit, CategoryDeviceViewport,
} from "../../../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import {
  resolveCategoryPhoto, resolveCategoryImageClasses, handleCategoryImageError,
} from "./categoryImageHelper";
import { resolveOuterAndMediaRadius, resolveCategoryActiveCols } from "./categoryResponsiveHelper";
import {
  DEFAULT_CATEGORY_DESIGN, resolveCategoryBadgeStyle, resolveCategoryCardSurfaceStyle,
  type ResolvedCategoryDesign,
} from "./categoryStyleUtils";

interface CategoryMesh3DRowProps {
  categories: CategoryItem[];
  carouselRef: RefObject<HTMLDivElement | null>;
  columnsDesktop?: number;
  columnsTablet?: number;
  columnsMobile?: number;
  previewViewport?: CategoryDeviceViewport;
  cardSize?: CategoryCardSize;
  cardSkin?: string;
  gapClass?: string;
  cardRadius?: string;
  cardRadiusClass?: string;
  hoverImgClass?: string;
  hoverCardClass?: string;
  showTitle?: boolean;
  showBadge?: boolean;
  showItemCount?: boolean;
  imagePosition?: CategoryImagePosition;
  imageFit?: CategoryImageFit;
  primaryColor?: string;
  textColor?: string;
  design?: ResolvedCategoryDesign;
  isEditable?: boolean;
  selectedSectionId?: string | null;
  selectedSubElement?: string | null;
  sectionId?: string;
  getCountLabel?: (cat: CategoryItem) => string;
  onEditItem?: (index: number, e?: React.MouseEvent) => void;
  onNavigate?: (category: CategoryItem, e?: React.MouseEvent) => void;
}

export const CategoryMesh3DRow: React.FC<CategoryMesh3DRowProps> = ({
  categories, carouselRef, columnsDesktop = 2, columnsTablet = 1, columnsMobile = 1,
  previewViewport = "desktop", cardSize = "balanced", cardSkin = "editorial", gapClass,
  cardRadius = "md", hoverImgClass = "", hoverCardClass = "", showTitle = true,
  showBadge = false, showItemCount = false, imagePosition = "center", imageFit = "cover",
  textColor, design = DEFAULT_CATEGORY_DESIGN, isEditable, selectedSectionId,
  selectedSubElement, sectionId, getCountLabel, onEditItem, onNavigate,
}) => {
  const d = design;
  const resolvedText = textColor || d.cardTextColor;
  const { outerRadiusClass } = resolveOuterAndMediaRadius(cardRadius === "full" ? "lg" : cardRadius);
  const activeCols = resolveCategoryActiveCols(columnsDesktop, columnsMobile, previewViewport, columnsTablet, "mesh-3d");
  const gridColsClass = activeCols === 2 ? "grid-cols-2" : "grid-cols-1";
  const heightClass =
    previewViewport === "mobile"
      ? cardSize === "compact" ? "h-[120px]" : cardSize === "large" ? "h-[170px]" : "h-[140px]"
      : previewViewport === "tablet"
      ? cardSize === "compact" ? "h-[150px]" : cardSize === "large" ? "h-[190px]" : "h-[168px]"
      : cardSize === "compact" ? "h-[160px]" : cardSize === "large" ? "h-[240px]" : "h-[200px]";

  const cardSurfaceStyle = resolveCategoryCardSurfaceStyle(d);
  const isFramed = cardSkin === "framed";
  const leftPanelBg =
    d.hasCustomCardBg || d.isDarkSurface
      ? d.cardBgColor
      : cardSkin === "soft-tint"
      ? "#F1F5F9"
      : "#FFFFFF";

  return (
    <div ref={carouselRef} className={`grid ${gridColsClass} ${gapClass || "gap-3.5"} w-full`} data-category-model="mesh-3d">
      {categories.map((cat, idx) => {
        const photoUrl = resolveCategoryPhoto(cat, idx);
        const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
        const idxLabel = String(idx + 1).padStart(2, "0");
        const countText = getCountLabel
          ? getCountLabel(cat)
          : cat.itemCount !== undefined && cat.itemCount !== ""
          ? `${cat.itemCount} articles`
          : cat.subtitle || "";
        const isCardSelected = isEditable && Boolean(sectionId) && selectedSectionId === sectionId && selectedSubElement === `category-items:${idx}`;

        return (
          <article
            key={cat.id || idx}
            onClick={(e) => { if (isEditable) onEditItem?.(idx, e); else onNavigate?.(cat, e); }}
            style={{ ...cardSurfaceStyle, color: resolvedText }}
            className={`group relative grid grid-cols-12 items-stretch overflow-hidden ${isFramed ? "border-2 ring-1 ring-slate-900/10 p-1.5 shadow-md" : "border shadow-[0_4px_16px_-4px_rgba(15,23,42,0.07)]"} transition-all duration-300 ease-out cursor-pointer select-none col-span-1 ${heightClass} ${outerRadiusClass} ${hoverCardClass} ${
              isCardSelected ? "ring-2 ring-[#2563EB] ring-offset-1" : ""
            }`}
          >
            <div style={{ backgroundColor: leftPanelBg, borderColor: d.cardBorderColor }} className={`col-span-5 min-w-0 p-3 @[768px]:p-4 flex flex-col justify-between z-10 border-r ${isFramed ? "rounded-l-lg" : ""}`}>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span style={{ color: d.mutedTextColor }} className="text-[10px] font-mono font-extrabold tracking-wider uppercase tabular-nums">
                    SPLIT #{idxLabel}
                  </span>
                  {showBadge && cat.badge && (
                    <span className="inline-block text-[9px] font-semibold tracking-wide px-2 py-0.5 rounded-sm leading-none truncate max-w-[85px]" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>
                      {cat.badge}
                    </span>
                  )}
                </div>

                {showTitle && (
                  <h3
                    className={`font-bold tracking-tight leading-snug line-clamp-2 ${cardSize === "large" ? "text-sm @[768px]:text-lg" : "text-xs @[768px]:text-base"}`}
                    style={{ color: resolvedText }}
                  >
                    {cat.name}
                  </h3>
                )}

                {(showTitle || (showItemCount && countText)) && (
                  <p style={{ color: d.mutedTextColor }} className="text-[10px] @[768px]:text-[11px] font-medium line-clamp-1 tabular-nums">
                    {showItemCount && countText ? countText : cat.subtitle || "Sélection Studio"}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                <span
                  style={{ backgroundColor: d.accentColor, color: d.badgeTextColor }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold transition-opacity group-hover:opacity-90"
                >
                  <span>Explorer</span>
                  <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </div>

            <div className="col-span-7 relative h-full overflow-hidden bg-slate-100">
              <img
                src={photoUrl} alt={cat.name} referrerPolicy="no-referrer"
                onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }}
                className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ease-out ${hoverImgClass}`}
              />
              {isEditable && (
                <button
                  type="button" onClick={(e) => { e.stopPropagation(); onEditItem?.(idx, e); }}
                  className="absolute top-2 right-2 z-20 bg-slate-900/90 hover:bg-slate-950 text-white text-[9px] font-bold px-2 py-1 rounded-md shadow-xs flex items-center gap-1 cursor-pointer border border-white/20"
                >
                  <Camera className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};
