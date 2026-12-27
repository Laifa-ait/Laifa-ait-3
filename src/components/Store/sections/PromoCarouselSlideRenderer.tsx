import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  CustomPageSectionStyles,
  CustomPageTheme,
  PromoCarouselStyleVariant,
  PromoSlide,
} from "../../../domains/seller/customPage.types";
import { resolveBannerPosition } from "../../../pages/Seller/StoreBuilder/components/inspector/controls/AlignmentMatrix3x3";
import { handleSmartLinkClick, safeNavigationHref } from "./safeNavigationHref";
import { EditorialHeading } from "../EditorialHeading";
import {
  resolveSectionButtonInlineStyle,
  resolveSectionImageFilterCss,
} from "./sectionStyleHelper";
import { ELEGANT_HERO_FALLBACK_IMG } from "./hero/HeroMinimalTextAndGuides";
import type { StudioViewportDevice } from "./responsiveInheritanceHelper";
import {
  hexToRgba,
  resolvePromoCardSurfaceStyle,
  resolvePromoCarouselColors,
  resolvePromoTypographySizes,
} from "./promoCarouselStyleUtils";
import {
  PromoLookbookPeekSlide,
  PromoSplitMagazineSlide,
} from "./PromoCarouselSpecialLayouts";

function handleSlideImageError(e: React.SyntheticEvent<HTMLImageElement>): void {
  if (e.currentTarget.dataset.fb) return;
  e.currentTarget.dataset.fb = "1";
  e.currentTarget.src = ELEGANT_HERO_FALLBACK_IMG;
}

interface PromoCarouselSlideRendererProps {
  slide: PromoSlide;
  nextSlide?: PromoSlide;
  slideIndex: number;
  totalSlides: number;
  carouselStyle: PromoCarouselStyleVariant;
  heightClass: string;
  overlayOpacity: number;
  globalPosition: ReturnType<typeof resolveBannerPosition>;
  styles: CustomPageSectionStyles;
  theme: CustomPageTheme;
  viewport?: StudioViewportDevice;
  isEditable?: boolean;
  onFocusSlide?: () => void;
  onNextSlide?: () => void;
}

export const PromoCarouselSlideRenderer: React.FC<PromoCarouselSlideRendererProps> = ({
  slide, nextSlide, slideIndex, totalSlides, carouselStyle, heightClass,
  overlayOpacity, globalPosition, styles, theme, viewport = "desktop",
  isEditable, onFocusSlide, onNextSlide,
}) => {
  const colors = resolvePromoCarouselColors(carouselStyle, styles, theme);
  const cardSurfaceStyle = resolvePromoCardSurfaceStyle(carouselStyle, styles, colors);
  const { titlePx, subtitlePx } = resolvePromoTypographySizes(theme, viewport, true);
  const ctaLabel = slide.ctaText?.trim() || "Découvrir l'offre";
  const safeHref = safeNavigationHref(slide.link || "#catalog") || "#catalog";
  const alpha = Math.min(0.92, Math.max(0, overlayOpacity / 100));
  const showOverlay = alpha > 0;
  const imgFilter = resolveSectionImageFilterCss(styles);
  const btnStyle = resolveSectionButtonInlineStyle(styles, theme);
  const slideImageSrc = slide.imageUrl?.trim() || ELEGANT_HERO_FALLBACK_IMG;
  const nextSlideImageSrc = nextSlide?.imageUrl?.trim() || slideImageSrc;

  const ctaJustifyClass =
    globalPosition.horizontal === "center"
      ? "justify-center"
      : globalPosition.horizontal === "right"
      ? "justify-end"
      : "justify-start";

  const textAlignClass =
    globalPosition.horizontal === "center"
      ? "text-center"
      : globalPosition.horizontal === "right"
      ? "text-end"
      : "text-start";

  const renderActionCta = () => {
    const commonClass =
      "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs @3xl/store:text-sm font-extrabold shadow-lg transition-transform active:scale-95 cursor-pointer";
    if (isEditable) {
      return (
        <button
          type="button"
          data-testid={`promo-slide-cta-${slideIndex}`}
          title="Cliquer pour modifier ce bouton"
          onClick={(e) => { e.stopPropagation(); onFocusSlide?.(); }}
          style={btnStyle}
          className={commonClass}
        >
          <span>{ctaLabel}</span>
          {styles.buttonShowArrow !== false && <ArrowRight className="w-4 h-4 rtl:rotate-180" />}
        </button>
      );
    }
    return (
      <a
        href={safeHref}
        onClick={(e) => handleSmartLinkClick(safeHref, e, slide.title || ctaLabel)}
        style={btnStyle}
        className={commonClass}
      >
        <span>{ctaLabel}</span>
        {styles.buttonShowArrow !== false && <ArrowRight className="w-4 h-4 rtl:rotate-180" />}
      </a>
    );
  };

  const sharedSpecialProps = {
    slide, nextSlide, slideIndex, totalSlides, heightClass, alpha, showOverlay, imgFilter,
    slideImageSrc, nextSlideImageSrc, globalPosition, styles, theme, colors, cardSurfaceStyle,
    titlePx, subtitlePx, ctaJustifyClass, isEditable, onFocusSlide, onNextSlide,
    onImageError: handleSlideImageError, renderActionCta,
  };

  if (carouselStyle === "split_magazine") return <PromoSplitMagazineSlide {...sharedSpecialProps} />;
  if (carouselStyle === "lookbook_peek") return <PromoLookbookPeekSlide {...sharedSpecialProps} />;

  const isGlass = carouselStyle === "floating_glass";
  const isSpotlight = carouselStyle === "offer_spotlight";
  const spotlightLabel = slide.highlightPrice || slide.badge;
  const spotlightConsumesBadge = isSpotlight && !slide.highlightPrice && Boolean(slide.badge);
  const fullScrimBg = !showOverlay
    ? undefined
    : isGlass
    ? hexToRgba(colors.overlayHex, alpha * 0.5)
    : `linear-gradient(to top, ${hexToRgba(colors.overlayHex, Math.min(0.95, alpha + 0.22))} 0%, ${hexToRgba(colors.overlayHex, alpha)} 55%, ${hexToRgba(colors.overlayHex, alpha * 0.25)} 100%)`;

  return (
    <div
      data-testid={`promo-slide-${carouselStyle}`}
      onClick={isEditable ? onFocusSlide : undefined}
      className={`relative ${heightClass} w-full bg-slate-950 overflow-hidden`}
    >
      <img
        src={slideImageSrc} alt={slide.title || "Promotion"} referrerPolicy="no-referrer"
        onError={handleSlideImageError} style={{ filter: imgFilter }}
        className="w-full h-full object-cover transition-all duration-700"
      />
      {isSpotlight && spotlightLabel && (
        <div
          data-testid="promo-spotlight-card"
          style={{
            backgroundColor: styles.badgeBgColor || "#FBBF24",
            color: (slide.highlightPrice && styles.priceColor) || styles.badgeTextColor || "#020617",
          }}
          className="absolute top-4 end-4 z-10 px-3.5 py-2 rounded-2xl font-black text-xs @3xl/store:text-sm shadow-xl flex items-center gap-1.5 border-2 border-white tabular-nums"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{spotlightLabel}</span>
        </div>
      )}
      <div
        data-testid="promo-slide-scrim"
        className={`absolute inset-0 p-5 @3xl/store:p-8 @5xl/store:p-10 pb-16 @3xl/store:pb-16 flex flex-col ${globalPosition.flexContainerClass}`}
        style={{ background: fullScrimBg }}
      >
        <div
          data-testid={isGlass ? "promo-floating-glass-card" : "promo-slide-content-box"}
          style={isGlass ? cardSurfaceStyle : undefined}
          className={
            isGlass
              ? `max-w-lg w-full p-5 @3xl/store:p-6 rounded-2xl border shadow-2xl space-y-2.5 ${textAlignClass}`
              : `max-w-2xl space-y-2.5 ${textAlignClass}`
          }
        >
          {slide.badge && !spotlightConsumesBadge && (
            <div>
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] @3xl/store:text-[11px] font-extrabold uppercase tracking-wider shadow-xs"
                style={{ backgroundColor: colors.badgeBgColor, color: colors.badgeTextColor, border: `1px solid ${colors.panelBorderColor}` }}
              >
                <Sparkles className="w-3 h-3" />
                <span>{slide.badge}</span>
              </span>
            </div>
          )}
          {slide.title && (
            <EditorialHeading
              as="h2" text={slide.title} theme={theme} sectionStyles={styles}
              accentColorOverride={styles.kickerColor || colors.accentColor}
              className="font-black tracking-tight leading-tight drop-shadow-sm break-words"
              style={{ color: colors.headingColor, fontSize: `${titlePx}px` }}
            />
          )}
          {slide.subtitle && (
            <p className="leading-relaxed max-w-xl line-clamp-2 @3xl/store:line-clamp-3 break-words" style={{ color: colors.subtitleColor, fontSize: `${subtitlePx}px` }}>
              {slide.subtitle}
            </p>
          )}
          <div className={`pt-1.5 flex flex-wrap items-center gap-2.5 ${ctaJustifyClass}`}>
            {renderActionCta()}
            {!isSpotlight && slide.highlightPrice && (
              <span
                style={{
                  color: colors.priceColor,
                  backgroundColor: isGlass ? colors.priceChipBg : "rgba(255,255,255,0.15)",
                  borderColor: isGlass ? colors.priceChipBorder : "rgba(255,255,255,0.25)",
                }}
                className="px-3.5 py-2 rounded-xl backdrop-blur-md border text-xs font-extrabold tabular-nums"
              >
                {slide.highlightPrice}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
