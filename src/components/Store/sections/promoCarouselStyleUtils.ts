import type React from "react";
import type {
  BannerContentPosition,
  CustomPageSectionStyles,
  CustomPageTheme,
  PromoCarouselSettings,
  PromoCarouselStyleVariant,
  PromoSlide,
} from "../../../domains/seller/customPage.types";
import { resolveBannerPosition } from "../../../pages/Seller/StoreBuilder/components/inspector/controls/AlignmentMatrix3x3";
import { isDarkColor, isValidThemeColor, readableTextColor } from "./themeColorUtils";
import type { SectionResponsiveConfig, StudioViewportDevice } from "./responsiveInheritanceHelper";

function parseHexToRgbTuple(rawColor?: string): [number, number, number] | null {
  if (!rawColor || typeof rawColor !== "string") return null;
  const trimmed = rawColor.trim();
  const varMatch = trimmed.match(/var\([^,]+,\s*(#[0-9a-fA-F]{3,6})\s*\)/);
  let hex = (varMatch ? varMatch[1] : trimmed).replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

export function hexToRgba(
  rawColor: string | undefined,
  alpha: number,
  fallbackRgb: [number, number, number] = [2, 6, 23]
): string {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 0));
  if (rawColor?.trim().toLowerCase() === "transparent") return "transparent";
  const [r, g, b] = parseHexToRgbTuple(rawColor) ?? fallbackRgb;
  return `rgba(${r}, ${g}, ${b}, ${Math.round(clamped * 1000) / 1000})`;
}

export interface ResolvedPromoColors {
  accentColor: string;
  headingColor: string;
  subtitleColor: string;
  badgeBgColor: string;
  badgeTextColor: string;
  priceColor: string;
  overlayHex: string;
  panelBgColor: string;
  panelBorderColor: string;
  isLightSurface: boolean;
  frameBgColor: string;
  counterColor: string;
  priceChipBg: string;
  priceChipBorder: string;
}

export function resolvePromoCarouselColors(
  carouselStyle: PromoCarouselStyleVariant,
  styles: CustomPageSectionStyles,
  theme: CustomPageTheme
): ResolvedPromoColors {
  const accentColor =
    styles.iconColor ||
    styles.buttonBgColor ||
    theme.accentColor ||
    theme.primaryColor ||
    "#0F172A";
  const overlayHex = isValidThemeColor(styles.overlayColor)
    ? (styles.overlayColor as string)
    : "#020617";

  const hasCustomSurface = Boolean(styles.cardBgColor || styles.backgroundColor);
  const rawPanelBg =
    carouselStyle === "split_magazine"
      ? styles.cardBgColor || styles.backgroundColor || "#0F172A"
      : carouselStyle === "floating_glass"
      ? styles.cardBgColor || (styles.colorScheme ? styles.backgroundColor : undefined) || "#020617"
      : "#020617";

  const usesCardSurface = carouselStyle === "split_magazine" || carouselStyle === "floating_glass";
  const isLightSurface =
    usesCardSurface && isValidThemeColor(rawPanelBg) ? !isDarkColor(rawPanelBg) : false;

  const defaultHeading = isLightSurface ? "#0F172A" : "#FFFFFF";
  const defaultSubtitle = isLightSurface ? "#475569" : "rgba(255,255,255,0.9)";

  const headingColor =
    styles.headingColor ||
    (usesCardSurface && hasCustomSurface && styles.textColor
      ? styles.textColor
      : !usesCardSurface && styles.textColor && !styles.colorScheme
      ? styles.textColor
      : defaultHeading);
  const subtitleColor =
    styles.subtitleColor ||
    (usesCardSurface && hasCustomSurface && styles.textColor
      ? styles.textColor
      : !usesCardSurface && styles.textColor && !styles.colorScheme
      ? styles.textColor
      : defaultSubtitle);

  const badgeBgColor =
    styles.badgeBgColor ||
    (carouselStyle === "offer_spotlight"
      ? accentColor
      : isLightSurface
      ? hexToRgba(accentColor, 0.12)
      : "rgba(255,255,255,0.16)");
  const badgeTextColor =
    styles.badgeTextColor ||
    (styles.badgeBgColor
      ? readableTextColor(styles.badgeBgColor)
      : carouselStyle === "offer_spotlight"
      ? readableTextColor(accentColor)
      : isLightSurface
      ? accentColor
      : "#FFFFFF");

  const priceColor =
    styles.priceColor || (isLightSurface ? accentColor : "#FCD34D");
  const panelBorderColor =
    styles.cardBorderColor ||
    (isLightSurface ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.18)");
  const frameBgColor =
    styles.cardBgColor || styles.backgroundColor || "#020617";

  return {
    accentColor,
    headingColor,
    subtitleColor,
    badgeBgColor,
    badgeTextColor,
    priceColor,
    overlayHex,
    panelBgColor: rawPanelBg,
    panelBorderColor,
    isLightSurface,
    frameBgColor,
    counterColor: isLightSurface ? "rgba(15,23,42,0.58)" : "rgba(255,255,255,0.68)",
    priceChipBg: isLightSurface ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.12)",
    priceChipBorder: isLightSurface ? "rgba(15,23,42,0.14)" : "rgba(255,255,255,0.22)",
  };
}

export function resolvePromoCardSurfaceStyle(
  carouselStyle: PromoCarouselStyleVariant,
  styles: CustomPageSectionStyles,
  colors: ResolvedPromoColors
): React.CSSProperties {
  const material = styles.cardMaterial || (carouselStyle === "floating_glass" ? "frosted-crystal" : "solid-matte");

  if (carouselStyle === "floating_glass") {
    const bgAlpha = material === "solid-matte" ? 0.96 : material === "velvet-shadow" ? 0.88 : 0.72;
    return {
      backgroundColor: isValidThemeColor(colors.panelBgColor)
        ? hexToRgba(colors.panelBgColor, bgAlpha)
        : colors.panelBgColor,
      borderColor: colors.panelBorderColor,
      backdropFilter: material === "solid-matte" ? "none" : "blur(16px)",
      boxShadow:
        material === "velvet-shadow"
          ? "0 24px 48px -12px rgba(2, 6, 23, 0.45)"
          : undefined,
    };
  }

  if (carouselStyle === "split_magazine") {
    return {
      backgroundColor: colors.panelBgColor,
      borderColor: colors.panelBorderColor,
      boxShadow:
        material === "velvet-shadow"
          ? "inset 0 1px 0 rgba(255,255,255,0.08)"
          : undefined,
    };
  }

  return {};
}

export function resolvePromoEffectivePosition(
  slide: PromoSlide | undefined,
  settings: PromoCarouselSettings,
  viewport: StudioViewportDevice = "desktop"
): ReturnType<typeof resolveBannerPosition> {
  const rawSettings = settings as unknown as Record<string, unknown>;
  const responsiveCfg = (rawSettings.responsive || {}) as SectionResponsiveConfig;
  const deviceAlignOverride =
    viewport === "mobile"
      ? responsiveCfg.mobile?.textAlignment ?? responsiveCfg.tablet?.textAlignment
      : viewport === "tablet"
      ? responsiveCfg.tablet?.textAlignment
      : undefined;

  const basePos = resolveBannerPosition(
    slide?.contentPosition || settings.contentPosition || "bottom-left",
    settings.textAlignment || "left",
    settings.verticalAlignment || "bottom"
  );

  if (deviceAlignOverride && deviceAlignOverride !== basePos.horizontal) {
    const overriddenPos: BannerContentPosition =
      basePos.vertical === "center" && deviceAlignOverride === "center"
        ? "center"
        : (`${basePos.vertical}-${deviceAlignOverride}` as BannerContentPosition);
    return resolveBannerPosition(overriddenPos, deviceAlignOverride, basePos.vertical);
  }

  return basePos;
}

export function resolvePromoTypographySizes(
  theme: CustomPageTheme,
  viewport: StudioViewportDevice = "desktop",
  alreadyScaled = false
): { titlePx: number; subtitlePx: number } {
  const rawTitle = typeof theme.titleFontSizePx === "number" ? theme.titleFontSizePx : 34;
  const rawBody = typeof theme.bodyFontSizePx === "number" ? theme.bodyFontSizePx : 15;
  const scale = alreadyScaled ? 1 : viewport === "mobile" ? 0.86 : viewport === "tablet" ? 0.94 : 1;
  return {
    titlePx: Math.max(18, Math.min(64, Math.round(rawTitle * scale))),
    subtitlePx: Math.max(12, Math.min(22, Math.round(rawBody))),
  };
}
