import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { CustomPageSectionStyles, CustomPageTheme, HeroBannerSettings, HeroSubElement } from "../../../../domains/seller/customPage.types";
import { Product } from "../../../../domains/product/product.types";
import { EditorialHeading } from "../../EditorialHeading";
import { StudioViewportDevice } from "../responsiveInheritanceHelper";
import { handleSmartLinkClick } from "../safeNavigationHref";
import { ELEGANT_HERO_FALLBACK_IMG, HeroCompositionGuides, resolvePosition9FlexClasses } from "../hero/HeroMinimalTextAndGuides";
import { usePuckStoreRuntime } from "../../../../pages/Seller/StoreBuilder/engine/puck.runtimeContext";
import { useStudioStore } from "../../../../pages/Seller/StoreBuilder/store/useStudioStore";
import { ResolvedHeroDeviceProfile, sanitizeHeroTitle } from "../hero/heroResponsiveHelper";
import {
  resolveBannerEffectiveShadow, resolveHeroBackgroundStyle, resolveHeroBorderCss, resolveHeroBoxShadowCss, resolveHeroImageFilterCss, resolveHeroTextShadowCss,
} from "../hero/heroVisualEffectsHelper";
import { ensureHeroFontLoaded, resolveHeroFontCss, resolveHeroTypographyStyles } from "../hero/heroTypographyHelper";
import { resolveHeroTextFrame } from "../hero/heroTextFrameHelper";
import {
  buildCinematicOverlayCss, resolveCinematicBannerConfig, resolveCinematicDeviceState, validateCinematicDestination,
} from "./cinematicBanner.utils";

export interface CinematicBannerRendererProps {
  settings: HeroBannerSettings;
  sectionStyles?: CustomPageSectionStyles;
  theme: CustomPageTheme;
  profile: ResolvedHeroDeviceProfile;
  previewViewport?: StudioViewportDevice;
  products?: Product[];
  isEditable?: boolean;
  isEdgeToEdge?: boolean;
  activeSubElement?: HeroSubElement | null;
  isSubSelected: (sub: HeroSubElement) => boolean;
  selectSub: (e: React.MouseEvent, sub: HeroSubElement) => void;
  getSubRing: (sub: HeroSubElement) => string;
  handleTextPatch?: (field: keyof HeroBannerSettings, val: string) => void;
}

export const CinematicBannerRenderer: React.FC<CinematicBannerRendererProps> = ({
  settings, sectionStyles, theme, profile, previewViewport = "desktop", products = [], isEditable = false, isEdgeToEdge = false, selectSub, getSubRing,
}) => {
  const { previewDir: runtimePreviewDir } = usePuckStoreRuntime();
  const studioPreviewDir = useStudioStore((s) => s.previewDir);
  const config = resolveCinematicBannerConfig(settings, theme);
  const deviceState = resolveCinematicDeviceState(config, previewViewport);
  const [imgError, setImgError] = useState(false);

  const rawSrc = deviceState.imageSrc || profile.activeImageSrc || "";
  useEffect(() => { setImgError(false); }, [rawSrc]);

  const resolvedSrc = !rawSrc || imgError ? ELEGANT_HERO_FALLBACK_IMG : rawSrc;
  const cleanTitle = sanitizeHeroTitle(config.title, settings.spotlightProductTitle);
  const showTitle = !settings.hideAllText && Boolean(cleanTitle.trim());
  const showSubtitle = !settings.hideAllText && settings.showSubtitle !== false && Boolean(config.subtitle.trim());
  const ctaLabel = (config.button.text || "").trim();
  const showCta = !settings.hideAllText && settings.showCta !== false && Boolean(ctaLabel);

  const resolvedDir: "ltr" | "rtl" = isEditable
    ? studioPreviewDir
    : runtimePreviewDir === "rtl" || (typeof document !== "undefined" && document.documentElement.dir === "rtl")
      ? "rtl"
      : "ltr";
  const effectiveTextAlign = config.responsive?.[previewViewport]?.textAlign || deviceState.textAlign || profile.textAlign;
  const posFlex = resolvePosition9FlexClasses(deviceState.textPosition9);
  const alignClass = effectiveTextAlign === "center" ? "items-center text-center" : effectiveTextAlign === "right" ? "items-end text-end" : "items-start text-start";
  const isOverlayDisabled = settings.overlayEnabled === false || config.overlay.intensity === 0;
  const overlayCss = isOverlayDisabled ? {} : buildCinematicOverlayCss(config.overlay, deviceState.textPosition9, settings.overlayColor || sectionStyles?.overlayColor, resolvedDir);
  const filterCss = resolveHeroImageFilterCss(settings);
  const textShadowCss = resolveHeroTextShadowCss(settings.textShadow);
  const bannerShadowCss = resolveBannerEffectiveShadow(settings, theme);
  const backdropBgStyle = resolveHeroBackgroundStyle(settings, theme, config.colors.backdropColor);

  useEffect(() => {
    ensureHeroFontLoaded(settings.titleFontFamily || config.typography.titleFontFamily);
    ensureHeroFontLoaded(settings.subtitleFontFamily);
  }, [settings.titleFontFamily, settings.subtitleFontFamily, config.typography.titleFontFamily]);

  const { titleStyle: wordTitleStyle, subtitleStyle: wordSubtitleStyle } = resolveHeroTypographyStyles(settings, profile, theme, sectionStyles);
  const textFrame = resolveHeroTextFrame(settings, theme, profile, false);
  const resolvedTitleFont = resolveHeroFontCss(settings.titleFontFamily || config.typography.titleFontFamily, theme.headingFontFamily || theme.fontFamily);
  const resolvedButtonFont = resolveHeroFontCss(config.button.fontFamily, theme.fontFamily);

  const destination = validateCinematicDestination(config.button, products);
  const shape = config.button.shape;
  const isOutline = shape === "outline";
  const isMinimal = shape === "minimal";
  const btnFontSizePx = deviceState.buttonSize === "sm" ? 12 : deviceState.buttonSize === "lg" ? 15 : 13;
  const btnPadX = isMinimal ? 4 : deviceState.viewport === "mobile" ? Math.min(24, config.button.paddingX) : config.button.paddingX;
  const btnPadY = isMinimal ? 6 : deviceState.viewport === "mobile" ? Math.min(12, config.button.paddingY) : config.button.paddingY;
  const btnRadiusPx = isMinimal ? 0 : typeof settings.ctaBorderRadiusPx === "number" ? settings.ctaBorderRadiusPx : shape === "pill" ? 999 : shape === "rectangle" ? 0 : config.button.borderRadiusPx;

  const hasPan = deviceState.panOffsetX !== 0 || deviceState.panOffsetY !== 0;
  const imgTransform = deviceState.zoom > 1 || hasPan ? (hasPan ? `scale(${deviceState.zoom}) translate(${deviceState.panOffsetX}%, ${deviceState.panOffsetY}%)` : `scale(${deviceState.zoom})`) : undefined;

  const baseRadiusPx = deviceState.borderRadiusPx;
  const borderRadiusCss = settings.usePerCornerRadius
    ? `${settings.borderRadiusTlPx ?? baseRadiusPx}px ${settings.borderRadiusTrPx ?? baseRadiusPx}px ${settings.borderRadiusBrPx ?? baseRadiusPx}px ${settings.borderRadiusBlPx ?? baseRadiusPx}px`
    : `${baseRadiusPx}px`;
  const effectiveTitlePx = profile.customTitleFontSizePx ?? deviceState.titleSizePx;
  const effectiveSubtitlePx = profile.customSubtitleFontSizePx ?? deviceState.subtitleSizePx;
  const effectiveMaxWidthPx = previewViewport === "desktop" ? deviceState.titleMaxWidthPx : profile.textBoxMaxWidth;
  const effectiveGapPx = previewViewport === "desktop" ? deviceState.textVerticalGapPx : profile.textVerticalGap;
  const ctaShadowCss = isMinimal ? undefined : resolveHeroBoxShadowCss(settings.ctaShadow, config.colors.buttonBgColor, settings.ctaShadowColor);
  const transparentCtaColor = settings.ctaTextColor || config.colors.titleColor;
  const interactiveAttrs = isEditable ? { "data-puck-overlay-portal": "true", "data-studio-interactive-control": "true" } : {};

  return (
    <div
      style={{
        paddingLeft: isEdgeToEdge ? "0px" : `${deviceState.marginHorizontalPx}px`,
        paddingRight: isEdgeToEdge ? "0px" : `${deviceState.marginHorizontalPx}px`,
        paddingTop: `${deviceState.marginVerticalPx}px`, paddingBottom: `${deviceState.marginVerticalPx}px`,
      }}
      className="w-full max-w-full overflow-visible"
    >
      <div
        data-testid="hero-model-cinema-full" data-hero-style="HeroFullBleed"
        data-cinematic-viewport={deviceState.viewport} data-cinematic-width={isEdgeToEdge ? "full" : config.layout.widthMode}
        className="relative flex flex-col w-full max-w-full overflow-hidden select-none"
        style={{
          height: `${deviceState.heightPx}px`, minHeight: `${deviceState.heightPx}px`, borderRadius: borderRadiusCss,
          boxShadow: bannerShadowCss,
          border: resolveHeroBorderCss(settings, isEdgeToEdge),
          ...backdropBgStyle,
        }}
      >
        <div
          data-sub-element="background" title={isEditable ? "Cliquer pour changer la photo" : undefined}
          onClick={(e) => selectSub(e, "background")}
          {...interactiveAttrs}
          className={`absolute inset-0 w-full h-full overflow-hidden ${isEditable ? "cursor-pointer" : ""} ${getSubRing("background")}`}
          style={{ backgroundColor: settings.imageStudioBg || "transparent" }}
        >
          <img
            data-testid="hero-pure-photo" src={resolvedSrc} alt={config.image.alt || cleanTitle || "Image principale de la bannière"}
            referrerPolicy="no-referrer" onError={() => { if (!imgError) setImgError(true); }}
            style={{ objectPosition: `${deviceState.focalX}% ${deviceState.focalY}%`, transform: imgTransform, transformOrigin: `${deviceState.focalX}% ${deviceState.focalY}%`, filter: filterCss }}
            className={`w-full h-full ${deviceState.imageFit === "contain" ? "object-contain p-2.5 @3xl/store:p-4" : "object-cover"} transition-transform duration-500`}
          />
        </div>

        {!isOverlayDisabled && (
          <div
            data-testid="cinematic-directional-veil"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[5] transition-opacity duration-300"
            style={{
              background:
                overlayCss.bannerOverlayBackground ||
                "linear-gradient(180deg, rgba(14,14,14,0.12) 0%, rgba(14,14,14,0.42) 65%, rgba(14,14,14,0.68) 100%)",
            }}
          />
        )}

        <HeroCompositionGuides isEditable={isEditable} showGuides={config.layout.showCompositionGuides} safePaddingPx={deviceState.innerPaddingPx} />

        <div className={`relative z-10 w-full flex-1 flex ${posFlex} pointer-events-none overflow-hidden`} style={{ padding: `${deviceState.innerPaddingPx}px` }}>
          <div
            data-testid="cinematic-localized-veil"
            data-text-frame-enabled={String(textFrame.enabled)}
            className="pointer-events-auto rounded-2xl transition-opacity max-w-full"
            style={{
              ...textFrame.frameStyle,
              marginLeft: `${deviceState.textBlockMarginX}px`, marginRight: `${deviceState.textBlockMarginX}px`,
              marginTop: `${deviceState.textBlockMarginY}px`, marginBottom: `${deviceState.textBlockMarginY}px`,
              ...(!textFrame.enabled
                ? {
                    padding: overlayCss.textScrimBackground ? "20px 24px" : "0px",
                    background: overlayCss.textScrimBackground || "transparent",
                  }
                : {}),
            }}
          >
            <div data-testid="hero-minimal-text-cluster" style={{ maxWidth: `${effectiveMaxWidthPx}px`, gap: `${effectiveGapPx}px`, textShadow: textShadowCss }} className={`flex flex-col w-full max-w-full ${alignClass}`}>
              {showTitle && (
                <div data-sub-element="title" onClick={(e) => selectSub(e, "title")} {...interactiveAttrs} className={`max-w-full ${getSubRing("title")}`}>
                  <EditorialHeading
                    text={cleanTitle} as="h1" theme={theme} sectionStyles={sectionStyles} accentColorOverride={sectionStyles?.kickerColor || theme.accentColor || theme.primaryColor}
                    style={{
                      fontFamily: resolvedTitleFont, fontSize: `${effectiveTitlePx}px`, fontWeight: config.typography.titleWeight,
                      lineHeight: config.typography.titleLineHeight, letterSpacing: `${config.typography.titleLetterSpacingEm}em`,
                      color: config.colors.titleColor, maxWidth: `${effectiveMaxWidthPx}px`,
                      ...wordTitleStyle,
                    }}
                    className="line-clamp-2 text-balance break-words"
                  />
                </div>
              )}

              {showSubtitle && (
                <p
                  data-testid="cinematic-subtitle" data-sub-element="subtitle" onClick={(e) => selectSub(e, "subtitle")}
                  {...interactiveAttrs}
                  style={{
                    color: config.colors.subtitleColor, fontSize: `${effectiveSubtitlePx}px`, fontWeight: config.typography.subtitleWeight,
                    lineHeight: config.typography.subtitleLineHeight, maxWidth: `${effectiveMaxWidthPx}px`,
                    ...wordSubtitleStyle,
                  }}
                  className={`opacity-95 break-words ${getSubRing("subtitle")}`}
                >
                  {config.subtitle}
                </p>
              )}

              {showCta && (
                <div className="pt-1 flex flex-wrap items-center gap-2.5 max-w-full">
                  <a
                    data-testid="hero-single-cta-btn" data-button-shape={shape} data-destination-type={config.button.targetType} data-destination-valid={String(destination.isValid)}
                    href={isEditable ? undefined : destination.resolvedHref} data-sub-element="ctaPrimary" title={isEditable ? "Cliquer pour modifier ce bouton" : undefined}
                    {...interactiveAttrs}
                    onClick={(e) => { if (isEditable) { e.preventDefault(); selectSub(e, "ctaPrimary"); return; } handleSmartLinkClick(destination.resolvedHref, e, cleanTitle); }}
                    style={{
                      fontFamily: resolvedButtonFont, fontSize: `${btnFontSizePx}px`, fontWeight: config.button.fontWeight, letterSpacing: `${config.button.letterSpacingEm}em`,
                      paddingLeft: `${btnPadX}px`, paddingRight: `${btnPadX}px`, paddingTop: `${btnPadY}px`, paddingBottom: `${btnPadY}px`,
                      backgroundColor: isOutline || isMinimal ? "transparent" : config.colors.buttonBgColor,
                      color: isOutline || isMinimal ? transparentCtaColor : config.colors.buttonTextColor,
                      borderColor: settings.ctaBorderColor || config.colors.titleColor,
                      borderWidth: isMinimal ? "0px" : `${isOutline ? Math.max(1, config.button.borderWidthPx || 2) : config.button.borderWidthPx}px`,
                      borderStyle: isMinimal ? "none" : isOutline || config.button.borderWidthPx > 0 ? "solid" : "none",
                      borderBottom: isMinimal ? `2px solid ${settings.ctaBorderColor || transparentCtaColor}` : undefined,
                      borderRadius: `${btnRadiusPx}px`, boxShadow: ctaShadowCss,
                    }}
                    className={`inline-flex items-center justify-center gap-2 transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 max-w-full truncate cursor-pointer ${getSubRing("ctaPrimary")}`}
                  >
                    <span className="truncate">{ctaLabel}</span>
                    {config.button.showArrow !== false && <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
