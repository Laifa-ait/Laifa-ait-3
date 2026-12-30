import React, { RefObject, useState } from "react";
import { ArrowUpRight, Camera, ChevronLeft, ChevronRight, Film } from "lucide-react";
import {
  CategoryItem, CategoryCardSize, CategoryImagePosition,
  CategoryImageFit, CategoryDeviceViewport,
} from "../../../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import {
  resolveCategoryPhoto, resolveCategoryImageClasses, handleCategoryImageError,
} from "./categoryImageHelper";
import {
  resolveAntiHoleSpanClass, resolveCategoryActiveCols, resolveOuterAndMediaRadius,
} from "./categoryResponsiveHelper";
import {
  DEFAULT_CATEGORY_DESIGN, resolveCategoryBadgeStyle, resolveCategoryCardSurfaceStyle,
  resolveCategoryOverlayCss, type ResolvedCategoryDesign,
} from "./categoryStyleUtils";
import { hexToRgba } from "../promoCarouselStyleUtils";

interface CategoryShopifyCardsProps {
  categories: CategoryItem[];
  layout: string;
  carouselRef?: RefObject<HTMLDivElement | null>;
  containerGridColsClass: string;
  gapClass: string;
  aspectRatioClass: string;
  cardRadius?: string;
  cardRadiusClass: string;
  hoverImgClass: string;
  hoverCardClass: string;
  effectiveOverlay: boolean;
  textPosition: string;
  overlayOpacity: number;
  glassmorphism: boolean;
  showTitle?: boolean;
  showBadge: boolean;
  showItemCount: boolean;
  cardSize?: CategoryCardSize;
  cardSkin?: string;
  columnsDesktop?: number;
  columnsTablet?: number;
  columnsMobile?: number;
  previewViewport?: CategoryDeviceViewport;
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
  onOpenPage: (cat: CategoryItem, e: React.MouseEvent) => void;
}

export const CategoryShopifyCards: React.FC<CategoryShopifyCardsProps> = ({
  categories, layout, carouselRef, containerGridColsClass, gapClass, aspectRatioClass,
  cardRadius = "md", hoverImgClass, hoverCardClass, overlayOpacity, showTitle = true,
  showBadge, showItemCount, cardSize = "balanced", columnsDesktop = 3, columnsTablet = 2,
  columnsMobile = 2, previewViewport = "desktop", imagePosition = "center", imageFit = "cover",
  textColor, primaryColor, design = DEFAULT_CATEGORY_DESIGN, isEditable,
  selectedSectionId, selectedSubElement, sectionId, getCountLabel, onCardClick, onEditItem,
}) => {
  const [scrollProgress, setScrollProgress] = useState<number>(25);
  const d = design;
  const resolvedText = textColor || d.cardTextColor;
  const resolvedPrimary = primaryColor || d.badgeBgColor;
  const { outerRadiusClass, mediaRadiusClass } = resolveOuterAndMediaRadius(cardRadius === "full" ? "lg" : cardRadius);
  const activeCols = resolveCategoryActiveCols(
    columnsDesktop, columnsMobile, previewViewport, columnsTablet, layout, categories.length, cardSize
  );

  if (layout === "carousel") {
    const slideWidthClass =
      previewViewport === "mobile"
        ? cardSize === "compact" ? "w-[68%] max-w-[260px]" : cardSize === "large" ? "w-[86%] max-w-[360px]" : "w-[78%] max-w-[320px]"
        : previewViewport === "tablet"
        ? cardSize === "compact" ? "w-[240px]" : cardSize === "large" ? "w-[340px]" : "w-[280px]"
        : cardSize === "compact" ? "w-[270px]" : cardSize === "large" ? "w-[420px]" : "w-[340px]";
    const scrimBg = resolveCategoryOverlayCss(d.overlayHex, overlayOpacity, "bottom");
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const max = el.scrollWidth - el.clientWidth;
      setScrollProgress(max <= 0 ? 100 : Math.min(100, Math.max(15, Math.round((Math.abs(el.scrollLeft) / max) * 85) + 15)));
    };
    const scrollByStep = (dir: number, e: React.MouseEvent) => {
      e.stopPropagation();
      const el = carouselRef?.current;
      if (!el) return;
      const isRtl = typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
      el.scrollBy({ left: (isRtl ? -dir : dir) * 320, behavior: "smooth" });
    };
    return (
      <div className="space-y-3" data-category-model="carousel">
        <div className="flex items-center justify-end gap-1.5">
          <button type="button" onClick={(e) => scrollByStep(-1, e)} style={{ backgroundColor: d.cardBgColor, borderColor: d.cardBorderColor, color: resolvedText }} className="w-8 h-8 rounded-full border flex items-center justify-center shadow-2xs transition-opacity hover:opacity-85 cursor-pointer"><ChevronLeft className="w-4 h-4 rtl:rotate-180" /></button>
          <button type="button" onClick={(e) => scrollByStep(1, e)} style={{ backgroundColor: d.cardBgColor, borderColor: d.cardBorderColor, color: resolvedText }} className="w-8 h-8 rounded-full border flex items-center justify-center shadow-2xs transition-opacity hover:opacity-85 cursor-pointer"><ChevronRight className="w-4 h-4 rtl:rotate-180" /></button>
        </div>
        <div ref={carouselRef} onScroll={handleScroll} className={`flex overflow-x-auto snap-x snap-mandatory ${gapClass} pb-2 scrollbar-none scroll-smooth`}>
          {categories.map((cat, idx) => {
            const photoUrl = resolveCategoryPhoto(cat, idx);
            const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
            const countText = getCountLabel(cat);
            const idxLabel = String(idx + 1).padStart(2, "0");
            return (
              <article key={cat.id || idx} onClick={(e) => onCardClick(cat, idx, e)} style={{ borderColor: d.cardBorderColor }} className={`group relative snap-start shrink-0 ${slideWidthClass} aspect-[3/4] ${outerRadiusClass} overflow-hidden bg-slate-900 border shadow-sm cursor-pointer select-none ${hoverCardClass}`}>
                <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
                <div data-testid="category-card-scrim" className="absolute inset-0 pointer-events-none" style={{ background: scrimBg }} />
                <div className="absolute top-3 start-3 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-sm bg-white/95 text-slate-900 text-[10px] font-mono font-bold tabular-nums">LOOK #{idxLabel}</span>
                  {showBadge && cat.badge && <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>{cat.badge}</span>}
                </div>
                <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    {showTitle && <h3 className="font-bold text-sm @[768px]:text-base tracking-tight truncate">{cat.name}</h3>}
                    {showItemCount && countText && <p className="text-[11px] text-white/80 truncate tabular-nums">{countText}</p>}
                  </div>
                  <span className="w-8 h-8 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0 shadow-xs"><ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" /></span>
                </div>
              </article>
            );
          })}
        </div>
        <div className="w-full h-1 bg-slate-200/80 rounded-full overflow-hidden"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${scrollProgress}%`, backgroundColor: d.accentColor }} /></div>
      </div>
    );
  }

  if (layout === "overlay") {
    const isMobilePoster = previewViewport === "mobile";
    const posterGridClass = isMobilePoster ? "grid-cols-1" : containerGridColsClass;
    const hasRemainder = !isMobilePoster && categories.length % activeCols !== 0;
    const posterHeightOrAspect = isMobilePoster
      ? cardSize === "compact" ? "h-[170px]" : cardSize === "large" ? "h-[245px]" : "h-[205px]"
      : hasRemainder
      ? cardSize === "compact" ? "h-[230px]" : cardSize === "large" ? "h-[360px]" : "h-[295px]"
      : cardSize === "compact" ? "aspect-[4/3]" : cardSize === "large" ? "aspect-[2/3]" : activeCols <= 2 ? "aspect-video" : "aspect-[3/4]";
    const cinemaScrim = resolveCategoryOverlayCss(d.overlayHex, overlayOpacity, "cinema");

    return (
      <div className={`grid ${posterGridClass} ${gapClass}`} data-category-model="overlay">
        {categories.map((cat, idx) => {
          const photoUrl = resolveCategoryPhoto(cat, idx);
          const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
          const countText = getCountLabel(cat);
          const idxLabel = String(idx + 1).padStart(2, "0");
          const spanClass = isMobilePoster ? "col-span-1" : resolveAntiHoleSpanClass(idx, categories.length, activeCols, "overlay");
          return (
            <article key={cat.id || idx} onClick={(e) => onCardClick(cat, idx, e)} style={{ borderRadius: "6px" }} className={`group relative overflow-hidden bg-black p-0 border-0 cursor-pointer select-none ${posterHeightOrAspect} ${spanClass} ${hoverCardClass}`}>
              <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
              <div data-testid="category-card-scrim" className="absolute inset-0 pointer-events-none" style={{ background: cinemaScrim }} />
              <div className="absolute inset-x-2.5 top-2 z-10 flex items-center justify-between text-[9px] font-mono tracking-widest uppercase text-white/85 border-b border-white/20 pb-1">
                <span className="flex items-center gap-1 tabular-nums"><Film className="w-3 h-3" style={{ color: d.accentColor }} /> SCENE #{idxLabel}</span>
                {showBadge && cat.badge && <span className="px-1.5 py-0.5 rounded-sm font-bold" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>{cat.badge}</span>}
              </div>
              <div className="absolute inset-x-3 bottom-2.5 z-10 flex items-end justify-between gap-2 border-t border-white/20 pt-1.5 text-white">
                <div className="min-w-0">
                  {showTitle ? <h3 className="font-extrabold text-sm @[768px]:text-base uppercase tracking-wider truncate drop-shadow-xs">{cat.name}</h3>
                    : <span className="text-[10px] font-mono tracking-widest uppercase text-white/80 tabular-nums">AFFICHE #{idxLabel}</span>}
                  {showTitle && showItemCount && countText && <p className="text-[10px] font-mono text-white/75 truncate tabular-nums">{countText}</p>}
                </div>
                <span className="w-7 h-7 rounded-sm bg-white/15 backdrop-blur-xs border border-white/35 text-white flex items-center justify-center shrink-0"><ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" /></span>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  const glassDockHasRemainder = layout === "glass-dock" && categories.length % activeCols !== 0;
  const glassDockSizeClass = glassDockHasRemainder
    ? (previewViewport === "mobile" ? "h-[230px]" : cardSize === "compact" ? "h-[260px]" : cardSize === "large" ? "h-[380px]" : "h-[320px]")
    : aspectRatioClass || "aspect-[4/5]";
  const glassScrim = resolveCategoryOverlayCss(d.overlayHex, overlayOpacity, "subtle");
  const glassDockBg = d.cardMaterial === "solid-matte" ? d.cardBgColor : hexToRgba(d.cardBgColor, d.isDarkSurface ? 0.8 : 0.78);
  const gridSurfaceStyle = resolveCategoryCardSurfaceStyle(d, {
    bgOverride: d.hasCustomCardBg || d.isDarkSurface ? d.cardBgColor : "#FAF8F5",
    borderOverride: d.hasCustomCardBg || d.isDarkSurface ? d.cardBorderColor : "#E5E0D8",
  });
  const pillBg = d.isDarkSurface ? "#1E293B" : d.hasCustomCardBg ? d.cardBgColor : "#FFFFFF";

  return (
    <div className={`grid ${containerGridColsClass} ${gapClass}`} data-category-model={layout}>
      {categories.map((cat, idx) => {
        const photoUrl = resolveCategoryPhoto(cat, idx);
        const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
        const countText = getCountLabel(cat);
        const idxLabel = String(idx + 1).padStart(2, "0");
        const spanClass = resolveAntiHoleSpanClass(idx, categories.length, activeCols, layout);
        const isCardSelected = isEditable && selectedSectionId === sectionId && selectedSubElement === `category-items:${idx}`;

        if (layout === "glass-dock") {
          const dockHeightPx = cardSize === "compact" ? "46px" : cardSize === "large" ? "62px" : "54px";
          return (
            <article key={cat.id || idx} onClick={(e) => onCardClick(cat, idx, e)} style={{ borderRadius: "24px" }} className={`group relative ${glassDockSizeClass} overflow-hidden bg-slate-900 cursor-pointer select-none shadow-sm ${spanClass} ${hoverCardClass} ${isCardSelected ? "ring-2 ring-[#2563EB]" : ""}`}>
              <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
              <div data-testid="category-card-scrim" className="absolute inset-0 pointer-events-none" style={{ background: glassScrim }} />
              {showBadge && cat.badge && <span className="absolute top-3 start-3 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>{cat.badge}</span>}
              {isEditable && <button type="button" onClick={(e) => onEditItem(idx, e)} className="absolute top-3 end-3 z-20 bg-slate-900/90 hover:bg-slate-950 text-white text-[9px] font-bold px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer border border-white/20"><Camera className="w-2.5 h-2.5" /></button>}
              {showTitle ? (
                <div
                  style={{
                    position: "absolute", bottom: "12px", left: "12px", right: "12px", height: dockHeightPx,
                    backdropFilter: d.cardMaterial === "solid-matte" ? "none" : "blur(16px)",
                    WebkitBackdropFilter: d.cardMaterial === "solid-matte" ? "none" : "blur(16px)",
                    backgroundColor: glassDockBg, border: `1px solid ${d.cardBorderColor}`, borderRadius: "16px", color: resolvedText,
                  }}
                  className="z-10 px-3.5 flex items-center justify-between gap-2 shadow-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span style={{ color: resolvedText }} className="px-2 py-0.5 rounded-md bg-current/10 text-[10px] font-mono font-extrabold tabular-nums shrink-0">#{idxLabel}</span>
                    <div className="min-w-0">
                      <h3 className={`font-bold tracking-tight truncate ${cardSize === "large" ? "text-sm @[768px]:text-base" : "text-xs @[768px]:text-sm"}`}>{cat.name}</h3>
                      {showItemCount && countText && <p style={{ color: d.mutedTextColor }} className="text-[10px] truncate tabular-nums">{countText}</p>}
                    </div>
                  </div>
                  <span style={{ backgroundColor: d.accentColor, color: d.badgeTextColor }} className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"><ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" /></span>
                </div>
              ) : (
                <span style={{ backgroundColor: glassDockBg, borderColor: d.cardBorderColor, color: resolvedText }} className="absolute bottom-3 end-3 z-10 w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center shadow-xs">
                  <ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />
                </span>
              )}
            </article>
          );
        }

        const gridPadClass = cardSize === "compact" ? "p-1.5 @[768px]:p-2.5" : cardSize === "large" ? "p-3 @[768px]:p-4" : "p-2 @[768px]:p-3.5";
        return (
          <article key={cat.id || idx} onClick={(e) => onCardClick(cat, idx, e)} style={gridSurfaceStyle} className={`group relative flex flex-col ${outerRadiusClass} border ${gridPadClass} shadow-[0_4px_18px_-6px_rgba(15,23,42,0.07)] cursor-pointer select-none col-span-1 ${hoverCardClass} ${isCardSelected ? "ring-2 ring-[#2563EB]" : ""}`}>
            <div data-testid="category-grid-media" style={{ borderColor: gridSurfaceStyle.borderColor }} className={`relative w-full ${aspectRatioClass} ${mediaRadiusClass} overflow-hidden bg-stone-200 border`}>
              <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
              {showBadge && cat.badge && <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-full text-[9px] font-semibold" style={resolveCategoryBadgeStyle(d, cat.badgeColor || resolvedPrimary)}>{cat.badge}</span>}
            </div>
            <div style={{ backgroundColor: pillBg, borderColor: gridSurfaceStyle.borderColor }} className="relative z-10 -mt-4 mx-auto px-3.5 py-1.5 rounded-full border shadow-xs flex items-center gap-2 max-w-[92%]">
              <span style={{ color: d.mutedTextColor }} className="text-[10px] font-mono font-bold tabular-nums shrink-0">N°{idxLabel}</span>
              {showTitle && <h3 className={`font-bold tracking-tight truncate ${cardSize === "large" ? "text-sm @[768px]:text-base" : "text-xs @[768px]:text-sm"}`} style={{ color: resolvedText }}>{cat.name}</h3>}
              <ArrowUpRight style={{ color: d.accentColor }} className="w-3.5 h-3.5 shrink-0 rtl:-scale-x-100" />
            </div>
            {showTitle && showItemCount && countText && <p style={{ color: d.mutedTextColor }} className="text-[10px] text-center mt-1.5 truncate tabular-nums">{countText}</p>}
          </article>
        );
      })}
    </div>
  );
};
