import React from "react";
import { Tag } from "lucide-react";
import type {
  CustomPageSectionStyles,
  CustomPageTheme,
  PromoSlide,
} from "../../../domains/seller/customPage.types";
import type { resolveBannerPosition } from "../../../pages/Seller/StoreBuilder/components/inspector/controls/AlignmentMatrix3x3";
import { EditorialHeading } from "../EditorialHeading";
import { hexToRgba, type ResolvedPromoColors } from "./promoCarouselStyleUtils";

export interface PromoSpecialLayoutProps {
  slide: PromoSlide;
  nextSlide?: PromoSlide;
  slideIndex: number;
  totalSlides: number;
  heightClass: string;
  alpha: number;
  showOverlay: boolean;
  imgFilter?: string;
  slideImageSrc: string;
  nextSlideImageSrc: string;
  globalPosition: ReturnType<typeof resolveBannerPosition>;
  styles: CustomPageSectionStyles;
  theme: CustomPageTheme;
  colors: ResolvedPromoColors;
  cardSurfaceStyle: React.CSSProperties;
  titlePx: number;
  subtitlePx: number;
  ctaJustifyClass: string;
  isEditable?: boolean;
  onFocusSlide?: () => void;
  onNextSlide?: () => void;
  onImageError: (e: React.SyntheticEvent<HTMLImageElement>) => void;
  renderActionCta: () => React.ReactNode;
}

export const PromoSplitMagazineSlide: React.FC<PromoSpecialLayoutProps> = ({
  slide, slideIndex, totalSlides, heightClass, alpha, showOverlay, imgFilter,
  slideImageSrc, globalPosition, styles, theme, colors, cardSurfaceStyle,
  titlePx, subtitlePx, ctaJustifyClass, isEditable, onFocusSlide, onImageError, renderActionCta,
}) => {
  const splitVerticalClass =
    globalPosition.vertical === "top"
      ? "justify-start"
      : globalPosition.vertical === "center"
      ? "justify-center"
      : "justify-between";

  const textAlignClass =
    globalPosition.horizontal === "center"
      ? "text-center"
      : globalPosition.horizontal === "right"
      ? "text-end"
      : "text-start";

  return (
    <div
      data-testid="promo-slide-split-magazine"
      onClick={isEditable ? onFocusSlide : undefined}
      style={{ backgroundColor: colors.panelBgColor }}
      className="grid grid-cols-1 @3xl/store:grid-cols-12 w-full overflow-hidden"
    >
      <div
        data-testid="promo-split-text-panel"
        style={cardSurfaceStyle}
        className={`@3xl/store:col-span-5 p-6 @3xl/store:p-8 @5xl/store:p-10 flex flex-col ${splitVerticalClass} gap-5 border-b @3xl/store:border-b-0 @3xl/store:border-e ${textAlignClass}`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span style={{ color: colors.counterColor }} className="text-[11px] font-mono tabular-nums font-bold tracking-widest uppercase">
              {String(slideIndex + 1).padStart(2, "0")} / {String(totalSlides).padStart(2, "0")}
            </span>
            {slide.badge && (
              <span
                className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                style={{ backgroundColor: colors.badgeBgColor, color: colors.badgeTextColor, border: `1px solid ${colors.accentColor}` }}
              >
                {slide.badge}
              </span>
            )}
          </div>
          {slide.title && (
            <EditorialHeading
              as="h2" text={slide.title} theme={theme} sectionStyles={styles}
              accentColorOverride={styles.kickerColor || colors.accentColor}
              className="font-black tracking-tight leading-tight break-words"
              style={{ color: colors.headingColor, fontSize: `${titlePx}px` }}
            />
          )}
          {slide.subtitle && (
            <p className="leading-relaxed line-clamp-3 break-words" style={{ color: colors.subtitleColor, fontSize: `${subtitlePx}px` }}>
              {slide.subtitle}
            </p>
          )}
        </div>
        <div className="space-y-3 pt-2 pb-10 @3xl/store:pb-8">
          {slide.highlightPrice && (
            <div className={`flex ${ctaJustifyClass}`}>
              <div
                style={{ color: colors.priceColor, backgroundColor: colors.priceChipBg, borderColor: colors.priceChipBorder }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-extrabold tabular-nums"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>{slide.highlightPrice}</span>
              </div>
            </div>
          )}
          <div className={`flex ${ctaJustifyClass}`}>{renderActionCta()}</div>
        </div>
      </div>
      <div
        data-testid={`promo-slide-image-${slideIndex}`}
        title={isEditable ? "Cliquer pour changer la photo" : undefined}
        className={`@3xl/store:col-span-7 relative ${heightClass} bg-slate-900 overflow-hidden ${isEditable ? "cursor-pointer" : ""}`}
      >
        <img
          src={slideImageSrc} alt={slide.title || "Offre"} referrerPolicy="no-referrer"
          onError={onImageError} style={{ filter: imgFilter }}
          className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
        />
        {showOverlay && styles.overlayColor && (
          <div
            data-testid="promo-slide-scrim"
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: hexToRgba(colors.overlayHex, alpha * 0.45) }}
          />
        )}
      </div>
    </div>
  );
};

export const PromoLookbookPeekSlide: React.FC<PromoSpecialLayoutProps> = ({
  slide, nextSlide, heightClass, alpha, showOverlay, imgFilter,
  slideImageSrc, nextSlideImageSrc, globalPosition, styles, theme, colors,
  titlePx, subtitlePx, ctaJustifyClass, isEditable, onFocusSlide, onNextSlide, onImageError, renderActionCta,
}) => {
  const lookbookBg = showOverlay
    ? `linear-gradient(to top, ${hexToRgba(colors.overlayHex, Math.min(0.95, alpha + 0.18))}, ${hexToRgba(colors.overlayHex, alpha * 0.42)}, transparent)`
    : undefined;

  const textAlignClass =
    globalPosition.horizontal === "center"
      ? "text-center"
      : globalPosition.horizontal === "right"
      ? "text-end"
      : "text-start";

  return (
    <div
      data-testid="promo-slide-lookbook-peek"
      onClick={isEditable ? onFocusSlide : undefined}
      style={{ backgroundColor: colors.frameBgColor }}
      className={`grid grid-cols-1 @3xl/store:grid-cols-12 gap-3 p-3 ${heightClass}`}
    >
      <div style={{ borderColor: colors.panelBorderColor }} className="@3xl/store:col-span-9 relative rounded-2xl overflow-hidden bg-slate-900 h-full border">
        <img
          src={slideImageSrc} alt={slide.title || "Lookbook"} referrerPolicy="no-referrer"
          onError={onImageError} style={{ filter: imgFilter }} className="w-full h-full object-cover"
        />
        <div
          data-testid="promo-slide-scrim"
          className={`absolute inset-0 p-6 @3xl/store:p-8 pb-16 flex flex-col ${globalPosition.flexContainerClass}`}
          style={{ background: lookbookBg }}
        >
          <div className={`max-w-xl space-y-2.5 ${textAlignClass}`}>
            {slide.badge && (
              <span style={{ backgroundColor: colors.badgeBgColor, color: colors.badgeTextColor }} className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md border border-white/25">
                {slide.badge}
              </span>
            )}
            {slide.title && (
              <EditorialHeading
                as="h2" text={slide.title} theme={theme} sectionStyles={styles}
                accentColorOverride={styles.kickerColor || colors.accentColor}
                style={{ color: colors.headingColor, fontSize: `${titlePx}px` }}
                className="font-black leading-tight drop-shadow-xs break-words"
              />
            )}
            {slide.subtitle && (
              <p className="line-clamp-2 break-words" style={{ color: colors.subtitleColor, fontSize: `${subtitlePx}px` }}>
                {slide.subtitle}
              </p>
            )}
            <div className={`pt-1 flex flex-wrap items-center gap-2.5 ${ctaJustifyClass}`}>
              {renderActionCta()}
              {slide.highlightPrice && (
                <span style={{ color: colors.priceColor }} className="px-3 py-1.5 rounded-xl bg-black/55 backdrop-blur-md border border-white/20 text-xs font-extrabold tabular-nums">
                  {slide.highlightPrice}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
      <div
        onClick={(e) => { e.stopPropagation(); onNextSlide?.(); }}
        style={{ borderColor: colors.panelBorderColor }}
        className="hidden @3xl/store:flex @3xl/store:col-span-3 relative rounded-2xl overflow-hidden bg-slate-900 h-full cursor-pointer group border"
      >
        <img
          src={nextSlideImageSrc} alt="" referrerPolicy="no-referrer"
          onError={onImageError} style={{ filter: imgFilter }}
          className="w-full h-full object-cover opacity-65 group-hover:opacity-90 group-hover:scale-105 transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-4 flex flex-col justify-end">
          <span data-testid="promo-lookbook-next-label" style={{ color: colors.accentColor }} className="text-[10px] font-mono uppercase tracking-widest font-bold inline-flex items-center gap-1">
            <span>Suivant</span> <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
          </span>
          <span className="text-xs font-bold text-white line-clamp-2 mt-0.5">
            {nextSlide?.title || "Diapositive suivante"}
          </span>
        </div>
      </div>
    </div>
  );
};
