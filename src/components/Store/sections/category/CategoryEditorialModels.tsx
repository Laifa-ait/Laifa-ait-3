import React, { useState } from "react";
import { ArrowUpRight, Camera } from "lucide-react";
import type { CategoryItem, CategoryCardSize, CategoryImagePosition, CategoryImageFit, CategoryDeviceViewport } from "../../../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import { resolveCategoryPhoto, resolveCategoryImageClasses, handleCategoryImageError } from "./categoryImageHelper";
import { resolveOuterAndMediaRadius } from "./categoryResponsiveHelper";
import { DEFAULT_CATEGORY_DESIGN, resolveCategoryBadgeStyle, resolveCategoryCardSurfaceStyle, resolveCategoryOverlayCss, type ResolvedCategoryDesign } from "./categoryStyleUtils";
import { hexToRgba } from "../promoCarouselStyleUtils";

interface CategoryEditorialModelsProps {
  categories: CategoryItem[];
  layout: "accordion" | "arch" | "polaroid" | "magazine";
  containerGridColsClass: string;
  gapClass: string;
  aspectRatioClass?: string;
  cardRadius?: string;
  hoverImgClass: string;
  hoverCardClass: string;
  textPosition?: string;
  overlayOpacity?: number;
  glassmorphism?: boolean;
  showTitle?: boolean;
  showBadge: boolean;
  showItemCount: boolean;
  cardSize?: CategoryCardSize;
  cardSkin?: string;
  columnsDesktop?: number;
  columnsTablet?: number;
  columnsMobile?: number;
  imagePosition?: CategoryImagePosition;
  imageFit?: CategoryImageFit;
  textColor?: string;
  primaryColor?: string;
  design?: ResolvedCategoryDesign;
  previewViewport?: CategoryDeviceViewport;
  isEditable?: boolean;
  selectedSectionId?: string | null;
  selectedSubElement?: string | null;
  sectionId: string;
  getCountLabel: (cat: CategoryItem) => string;
  onCardClick: (cat: CategoryItem, idx: number, e: React.MouseEvent) => void;
  onEditItem: (idx: number, e: React.MouseEvent) => void;
  onOpenPage: (cat: CategoryItem, e: React.MouseEvent) => void;
}

export const CategoryEditorialModels: React.FC<CategoryEditorialModelsProps> = ({
  categories, layout, containerGridColsClass, gapClass, cardRadius = "md",
  hoverImgClass, hoverCardClass, textPosition = "below", overlayOpacity = 0.4,
  glassmorphism = false, showTitle = true, showBadge, showItemCount, cardSize = "balanced",
  cardSkin = "editorial", imagePosition = "center", imageFit = "cover",
  textColor, design = DEFAULT_CATEGORY_DESIGN, previewViewport = "desktop",
  isEditable, selectedSectionId, selectedSubElement, sectionId, getCountLabel, onCardClick, onEditItem,
}) => {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const safeActiveIdx = categories.length > 0 ? Math.min(activeIdx, categories.length - 1) : 0;
  const d = design;
  const resolvedText = textColor || d.cardTextColor;
  const isDarkSkin = cardSkin === "dark-glass" || d.isDarkSurface;
  const isFramed = cardSkin === "framed";
  const isMobileSim = previewViewport === "mobile";
  const { outerRadiusClass, mediaRadiusClass } = resolveOuterAndMediaRadius(cardRadius === "full" ? "lg" : cardRadius);
  const cardSurfaceStyle = resolveCategoryCardSurfaceStyle(d);

  if (layout === "accordion") {
    const desktopRowH = cardSize === "compact" ? "h-[320px]" : cardSize === "large" ? "h-[520px]" : "h-[420px]";
    const mobileRowH = cardSize === "compact" ? "h-[200px]" : cardSize === "large" ? "h-[290px]" : "h-[240px]";
    const accScrim = resolveCategoryOverlayCss(d.overlayHex, overlayOpacity, "bottom");
    return (
      <div className={`flex ${isMobileSim ? "flex-col" : `flex-row ${desktopRowH}`} ${gapClass} w-full`} data-category-model="accordion">
        {categories.map((cat, idx) => {
          const photoUrl = resolveCategoryPhoto(cat, idx);
          const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
          const countText = getCountLabel(cat);
          const isExpanded = safeActiveIdx === idx;
          const idxLabel = String(idx + 1).padStart(2, "0");
          return (
            <article
              key={cat.id || idx}
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={(e) => { if (!isExpanded) { e.stopPropagation(); setActiveIdx(idx); return; } onCardClick(cat, idx, e); }}
              style={{ transition: "flex 400ms cubic-bezier(0.16, 1, 0.3, 1), height 400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 250ms ease", borderColor: d.cardBorderColor }}
              className={`group relative overflow-hidden ${outerRadiusClass} cursor-pointer select-none bg-slate-900 ${isFramed ? "border-2 ring-1 ring-slate-900/15" : "border"} ${hoverCardClass} ${
                isMobileSim ? (isExpanded ? `${mobileRowH} shadow-md` : "h-[68px] opacity-90") : isExpanded ? "flex-[3.5] shadow-md" : "flex-1 opacity-90 hover:opacity-100"
              }`}
            >
              <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`absolute inset-0 w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
              <div data-testid="category-card-scrim" className="absolute inset-0 pointer-events-none" style={{ background: accScrim }} />
              <div className="absolute top-3 start-3 z-10 flex items-center gap-2 text-[11px] font-mono font-semibold text-white/90">
                <span className="tabular-nums">{idxLabel}</span>
                {showBadge && cat.badge && isExpanded && (
                  <span className="px-2 py-0.5 rounded-sm text-[10px] font-semibold" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>{cat.badge}</span>
                )}
              </div>
              {isEditable && (
                <button type="button" aria-label={`Modifier l'image de ${cat.name}`} onClick={(e) => onEditItem(idx, e)} className="absolute top-3 end-3 z-20 bg-slate-900/90 text-white text-[10px] font-medium px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer border border-white/20"><Camera className="w-3 h-3" /></button>
              )}
              <div className="absolute inset-x-3 bottom-3 z-10">
                {isExpanded ? (
                  showTitle ? (
                    <div style={{ ...cardSurfaceStyle, color: resolvedText }} className={`rounded-lg backdrop-blur-md p-3 shadow-xs flex items-center justify-between gap-2 ${isFramed ? "border-2" : "border"}`}>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm @[768px]:text-base tracking-tight truncate">{cat.name}</h3>
                        <p style={{ color: d.mutedTextColor }} className="text-xs truncate mt-0.5 tabular-nums">{showItemCount && countText ? countText : cat.subtitle || "Découvrir"}</p>
                      </div>
                      <span style={{ backgroundColor: d.accentColor, color: d.badgeTextColor }} className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"><ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" /></span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-2">
                      {showItemCount && countText && <span style={{ ...cardSurfaceStyle, color: resolvedText }} className="px-2.5 py-1 rounded-md border text-[11px] font-medium tabular-nums backdrop-blur-md">{countText}</span>}
                      <span style={{ backgroundColor: d.accentColor, color: d.badgeTextColor }} className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm"><ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" /></span>
                    </div>
                  )
                ) : (
                  <div className="flex items-center justify-between gap-2 px-1">
                    {showTitle && <span className="font-semibold text-xs text-white truncate drop-shadow-xs">{cat.name}</span>}
                    <ArrowUpRight className="w-3.5 h-3.5 text-white shrink-0 ms-auto rtl:-scale-x-100" />
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  if (layout === "magazine") {
    const activeCat = categories[safeActiveIdx];
    const activePhoto = activeCat ? resolveCategoryPhoto(activeCat, safeActiveIdx) : "";
    const activeImg = activeCat ? resolveCategoryImageClasses(activeCat, imagePosition, imageFit) : { posClass: "object-center", fitClass: "object-cover" };
    const desktopMagH = cardSize === "compact" ? "h-[380px]" : cardSize === "large" ? "h-[540px]" : "h-[460px]";
    const mobileMagH = cardSize === "compact" ? "h-[180px]" : cardSize === "large" ? "h-[270px]" : "h-[220px]";
    const magScrim = resolveCategoryOverlayCss(d.overlayHex, overlayOpacity, "bottom");

    return (
      <div className={`flex ${isMobileSim ? "flex-col" : `flex-row ${desktopMagH}`} ${gapClass} w-full items-stretch`} data-category-model="magazine">
        {activeCat && (
          <div onClick={(e) => onCardClick(activeCat, safeActiveIdx, e)} style={{ borderColor: d.cardBorderColor }} className={`${isMobileSim ? `w-full ${mobileMagH} order-1` : "w-[55%] h-full order-2"} relative ${outerRadiusClass} overflow-hidden bg-slate-100 ${isFramed ? "border-2 ring-1 ring-slate-900/10 shadow-sm" : "border shadow-xs"} cursor-pointer group aspect-[4/3] transition-shadow duration-200 ${hoverCardClass}`}>
            <img src={activePhoto} alt={activeCat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, safeActiveIdx)} style={{ filter: d.imageFilter }} className={`absolute inset-0 w-full h-full ${activeImg.posClass} ${activeImg.fitClass} transition-transform duration-500 ${hoverImgClass}`} />
            <div data-testid="category-card-scrim" className="absolute inset-0 pointer-events-none" style={{ background: magScrim }} />
            <div style={{ ...cardSurfaceStyle, color: resolvedText }} className="absolute inset-x-3 bottom-3 p-3 rounded-lg backdrop-blur-md border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span style={{ color: d.mutedTextColor }} className="text-[10px] font-mono tabular-nums uppercase tracking-wider block">
                  {String(safeActiveIdx + 1).padStart(2, "0")}{showBadge && activeCat.badge ? ` · ${activeCat.badge}` : ""}
                </span>
                {showTitle && <h4 className="text-sm font-semibold truncate">{activeCat.name}</h4>}
              </div>
              <span style={{ backgroundColor: d.accentColor, color: d.badgeTextColor }} className="px-3 py-1.5 rounded-md text-xs font-semibold shrink-0 whitespace-nowrap">Explorer</span>
            </div>
          </div>
        )}
        <div style={{ ...cardSurfaceStyle, color: resolvedText }} className={`${isMobileSim ? "w-full order-2" : "w-[45%] h-full order-1 overflow-y-auto"} ${outerRadiusClass} ${isFramed ? "border-2 ring-1 ring-slate-900/10 shadow-xs" : "border"} flex flex-col justify-between divide-y ${isDarkSkin ? "divide-white/10" : "divide-slate-200/80"}`}>
          {categories.map((cat, idx) => {
            const photoUrl = resolveCategoryPhoto(cat, idx);
            const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
            const countText = getCountLabel(cat);
            return (
              <div key={cat.id || idx} onMouseEnter={() => setActiveIdx(idx)} onClick={(e) => { setActiveIdx(idx); onCardClick(cat, idx, e); }} className={`group flex-1 flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors cursor-pointer ${safeActiveIdx === idx ? (isDarkSkin ? "bg-white/10" : "bg-slate-900/[0.04]") : isDarkSkin ? "hover:bg-white/5" : "hover:bg-slate-50"}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <span style={{ color: d.mutedTextColor }} className="text-xs font-mono font-bold tabular-nums">{String(idx + 1).padStart(2, "0")}</span>
                  <div className={`w-11 h-11 ${mediaRadiusClass} overflow-hidden shrink-0 bg-slate-100 ring-1 ring-black/5`}><img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass}`} /></div>
                  <div className="min-w-0">
                    {showTitle && <h3 className="font-semibold tracking-tight truncate text-xs @[768px]:text-sm">{cat.name}</h3>}
                    {showItemCount && countText && <p style={{ color: d.mutedTextColor }} className="text-[11px] truncate tabular-nums">{countText}</p>}
                  </div>
                </div>
                <ArrowUpRight style={{ color: d.mutedTextColor }} className="w-3.5 h-3.5 shrink-0 transition-colors rtl:-scale-x-100" />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const isOverlayTitle = textPosition === "overlay-bottom" || textPosition === "overlay-center";
  const archScrim = resolveCategoryOverlayCss(d.overlayHex, overlayOpacity, textPosition === "overlay-center" ? "center" : "bottom");
  const archPad = cardSize === "compact" ? "p-1.5" : cardSize === "large" ? "p-3" : "p-2";
  const archTitleCls = cardSize === "large" ? "text-sm @[768px]:text-base" : "text-xs @[768px]:text-sm";
  const polaroidPad = cardSize === "compact" ? "8px 8px 36px 8px" : cardSize === "large" ? "14px 14px 48px 14px" : "12px 12px 44px 12px";
  const polaroidFootH = cardSize === "compact" ? "h-[36px]" : cardSize === "large" ? "h-[48px]" : "h-[44px]";

  return (
    <div className={`grid ${containerGridColsClass} ${gapClass}`} data-category-model={layout}>
      {categories.map((cat, idx) => {
        const photoUrl = resolveCategoryPhoto(cat, idx);
        const { posClass, fitClass } = resolveCategoryImageClasses(cat, imagePosition, imageFit);
        const countText = getCountLabel(cat);
        const idxLabel = String(idx + 1).padStart(2, "0");
        const isCardSelected = isEditable && selectedSectionId === sectionId && selectedSubElement === `category-items:${idx}`;

        if (layout === "arch") {
          const archRadiusStyle: React.CSSProperties = { borderRadius: "999px 999px 12px 12px" };
          const archGlassStyle: React.CSSProperties | undefined = glassmorphism
            ? { backgroundColor: hexToRgba(d.cardBgColor, 0.85), color: resolvedText, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }
            : undefined;
          return (
            <article key={cat.id || idx} onClick={(e) => onCardClick(cat, idx, e)} style={{ ...cardSurfaceStyle, ...archRadiusStyle }} className={`group flex flex-col overflow-hidden cursor-pointer select-none transition-all duration-200 ${archPad} border shadow-2xs col-span-1 ${hoverCardClass} ${isCardSelected ? "ring-2 ring-[var(--studio-focus,#2563EB)]" : ""}`}>
              <div style={archRadiusStyle} className="relative w-full aspect-[3/4] overflow-hidden bg-slate-100">
                <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
                <div style={{ borderRadius: "999px 999px 10px 10px" }} className="absolute inset-2 border border-white/40 pointer-events-none z-10" />
                {showBadge && cat.badge && (
                  <span className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full text-[9px] font-bold shadow-xs" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>{cat.badge}</span>
                )}
                {showTitle && isOverlayTitle && (
                  <div data-testid="category-card-scrim" className={`absolute inset-x-0 bottom-0 p-3 flex flex-col ${textPosition === "overlay-center" ? "inset-0 items-center justify-center text-center" : "justify-end text-center"}`} style={{ background: archScrim }}>
                    <h3 style={archGlassStyle} className={`font-semibold ${archTitleCls} tracking-tight line-clamp-1 ${glassmorphism ? "px-2.5 py-1 rounded-md border border-white/25" : "text-white drop-shadow-xs"}`}>{cat.name}</h3>
                  </div>
                )}
              </div>
              <div className="pt-2.5 pb-1 px-2 text-center flex items-center justify-between gap-2">
                <span style={{ color: d.mutedTextColor }} className="text-[11px] font-mono tabular-nums">{idxLabel}</span>
                <div className="min-w-0 flex-1">
                  {showTitle && !isOverlayTitle && (
                    <h3 className={`font-semibold ${archTitleCls} tracking-tight truncate`} style={{ color: resolvedText }}>{cat.name}</h3>
                  )}
                  {showItemCount && countText && <p style={{ color: d.mutedTextColor }} className="text-[10px] truncate tabular-nums">{countText}</p>}
                </div>
                <ArrowUpRight style={{ color: d.accentColor }} className="w-3.5 h-3.5 shrink-0" />
              </div>
            </article>
          );
        }

        const galleryAspect = cardSize === "large" ? "aspect-[4/5]" : "aspect-square";
        return (
          <article key={cat.id || idx} onClick={(e) => onCardClick(cat, idx, e)} style={{ ...cardSurfaceStyle, padding: polaroidPad, borderRadius: "8px" }} className={`group relative flex flex-col border shadow-2xs transition-all duration-200 cursor-pointer select-none col-span-1 ${hoverCardClass} ${isCardSelected ? "ring-2 ring-[var(--studio-focus,#2563EB)]" : ""}`}>
            <div className={`relative w-full ${galleryAspect} rounded-sm overflow-hidden bg-slate-100 ring-1 ring-black/5`}>
              <img src={photoUrl} alt={cat.name} referrerPolicy="no-referrer" onError={(e) => handleCategoryImageError(e, idx)} style={{ filter: d.imageFilter }} className={`w-full h-full ${posClass} ${fitClass} transition-transform duration-500 ${hoverImgClass}`} />
              {showBadge && cat.badge && (
                <span className="absolute top-2 start-2 px-2 py-0.5 rounded-sm text-[9px] font-bold shadow-xs" style={resolveCategoryBadgeStyle(d, cat.badgeColor)}>{cat.badge}</span>
              )}
            </div>
            <div className={`absolute inset-x-3 bottom-0 ${polaroidFootH} flex items-center justify-between gap-2`}>
              <div className="flex items-center gap-2 min-w-0">
                <span style={{ color: d.mutedTextColor }} className="text-[11px] font-mono tabular-nums shrink-0">{idxLabel}</span>
                {showTitle && <h3 className={`font-semibold ${archTitleCls} tracking-tight truncate`} style={{ color: resolvedText }}>{cat.name}</h3>}
              </div>
              {showItemCount && countText ? (
                <span style={{ color: d.mutedTextColor }} className="text-[11px] font-mono tabular-nums shrink-0">{countText}</span>
              ) : (
                <ArrowUpRight style={{ color: d.accentColor }} className="w-3.5 h-3.5 shrink-0" />
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};
