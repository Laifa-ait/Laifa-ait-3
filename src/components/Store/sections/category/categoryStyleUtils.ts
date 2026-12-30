import type React from "react";
import type {
  CustomPageSectionStyles,
  CustomPageTheme,
} from "../../../../domains/seller/customPage.types";
import type { CategoryDeviceViewport } from "../../../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import {
  resolveSectionImageFilterCss,
} from "../sectionStyleHelper";
import { isDarkColor, isValidThemeColor, readableTextColor } from "../themeColorUtils";
import { hexToRgba } from "../promoCarouselStyleUtils";

export interface ResolvedCategoryDesign {
  isDarkSurface: boolean;
  isBorderless: boolean;
  hasCustomCardBg: boolean;
  cardBgColor: string;
  cardSubtleBgColor: string;
  cardBorderColor: string;
  cardTextColor: string;
  mutedTextColor: string;
  accentColor: string;
  badgeBgColor: string;
  badgeTextColor: string;
  overlayHex: string;
  imageFilter?: string;
  cardMaterial?: "solid-matte" | "frosted-crystal" | "velvet-shadow";
  titlePx: number;
  subtitlePx: number;
}

export const DEFAULT_CATEGORY_DESIGN: ResolvedCategoryDesign = {
  isDarkSurface: false,
  isBorderless: false,
  hasCustomCardBg: false,
  cardBgColor: "#FFFFFF",
  cardSubtleBgColor: "#F8FAFC",
  cardBorderColor: "rgba(15,23,42,0.12)",
  cardTextColor: "#0F172A",
  mutedTextColor: "#64748B",
  accentColor: "#0F172A",
  badgeBgColor: "#0F172A",
  badgeTextColor: "#FFFFFF",
  overlayHex: "#090D16",
  titlePx: 24,
  subtitlePx: 14,
};

export function resolveCategoryDesign(
  styles: CustomPageSectionStyles = {},
  theme: CustomPageTheme,
  cardSkin = "editorial",
  viewport: CategoryDeviceViewport = "desktop"
): ResolvedCategoryDesign {
  const accentColor =
    styles.iconColor ||
    styles.buttonBgColor ||
    theme.accentColor ||
    theme.primaryColor ||
    "#0F172A";

  const isBorderless = cardSkin === "borderless";
  const rawHasCustomCardBg = Boolean(styles.cardBgColor && isValidThemeColor(styles.cardBgColor));
  const hasExplicitBg = Boolean(styles.backgroundColor && isValidThemeColor(styles.backgroundColor) && styles.backgroundColor.trim().toLowerCase() !== "transparent");
  const fallbackThemeBg = theme.surfaceColor || theme.canvasColor;
  const sectionBgIsDark = Boolean(
    (hasExplicitBg && isDarkColor(styles.backgroundColor as string)) ||
      (!hasExplicitBg && fallbackThemeBg && isValidThemeColor(fallbackThemeBg) && isDarkColor(fallbackThemeBg)) ||
      styles.colorScheme === "scheme_4"
  );
  const explicitCardSkinOverridesBg = isBorderless || cardSkin === "dark-glass" || cardSkin === "soft-tint" || cardSkin === "framed";
  const hasCustomCardBg = rawHasCustomCardBg && !explicitCardSkinOverridesBg;

  const isDarkSurface = isBorderless
    ? sectionBgIsDark
    : cardSkin === "dark-glass"
    ? true
    : cardSkin === "soft-tint" || cardSkin === "framed"
    ? sectionBgIsDark
    : hasCustomCardBg
    ? isDarkColor(styles.cardBgColor as string)
    : sectionBgIsDark;

  const defaultBg = isBorderless
    ? "transparent"
    : isDarkSurface
    ? "#0F172A"
    : cardSkin === "soft-tint"
    ? "#F3EFEA"
    : "#FFFFFF";
  const cardBgColor = isBorderless ? "transparent" : hasCustomCardBg ? (styles.cardBgColor as string) : defaultBg;
  const cardSubtleBgColor = isDarkSurface ? "#111827" : "#F8FAFC";
  const cardBorderColor = isBorderless
    ? "transparent"
    : cardSkin === "framed"
    ? isDarkSurface ? "rgba(255,255,255,0.28)" : "rgba(15,23,42,0.24)"
    : styles.cardBorderColor || (isDarkSurface ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.12)");

  const autoCardInk =
    !isBorderless && isValidThemeColor(cardBgColor)
      ? readableTextColor(cardBgColor)
      : isDarkSurface
      ? "#FFFFFF"
      : "#0F172A";

  const cardTextColor =
    styles.cardTextColor ||
    (styles.textColor && !hasCustomCardBg && !sectionBgIsDark
      ? styles.textColor
      : autoCardInk);

  const mutedTextColor = isDarkSurface ? "#94A3B8" : "#64748B";
  const badgeBgColor = styles.badgeBgColor || accentColor;
  const badgeTextColor = styles.badgeTextColor || readableTextColor(badgeBgColor);
  const overlayHex = isValidThemeColor(styles.overlayColor)
    ? (styles.overlayColor as string)
    : "#090D16";
  const imageFilter = resolveSectionImageFilterCss(styles);

  const rawTitle = typeof theme.titleFontSizePx === "number" ? theme.titleFontSizePx : 26;
  const rawBody = typeof theme.bodyFontSizePx === "number" ? theme.bodyFontSizePx : 14;
  const scale = viewport === "mobile" ? 0.85 : viewport === "tablet" ? 0.93 : 1;

  return {
    isDarkSurface,
    isBorderless,
    hasCustomCardBg,
    cardBgColor,
    cardSubtleBgColor,
    cardBorderColor,
    cardTextColor,
    mutedTextColor,
    accentColor,
    badgeBgColor,
    badgeTextColor,
    overlayHex,
    imageFilter,
    cardMaterial: isBorderless ? undefined : styles.cardMaterial,
    titlePx: Math.max(16, Math.min(48, Math.round(rawTitle * scale))),
    subtitlePx: Math.max(11, Math.min(20, Math.round(rawBody))),
  };
}

export function resolveCategoryCardSurfaceStyle(
  design: ResolvedCategoryDesign,
  options?: { bgOverride?: string; borderOverride?: string; respectTransparentEditorial?: boolean }
): React.CSSProperties {
  if (design.isBorderless) return { backgroundColor: "transparent", borderColor: "transparent" };
  const material = design.cardMaterial;
  const baseBg = options?.bgOverride ?? design.cardBgColor;
  const useTransparent = Boolean(options?.respectTransparentEditorial && !design.hasCustomCardBg && !design.isDarkSurface && !material);

  const backgroundColor = useTransparent
    ? undefined
    : material === "frosted-crystal" && isValidThemeColor(baseBg)
    ? hexToRgba(baseBg, 0.78)
    : baseBg;

  const boxShadow =
    material === "velvet-shadow"
      ? "0 18px 36px -12px rgba(2, 6, 23, 0.28)"
      : undefined;

  const backdropFilter =
    material === "frosted-crystal" ? "blur(12px)" : undefined;

  return {
    ...(backgroundColor ? { backgroundColor } : {}),
    borderColor: options?.borderOverride ?? design.cardBorderColor,
    ...(backdropFilter ? { backdropFilter, WebkitBackdropFilter: backdropFilter } : {}),
    ...(boxShadow ? { boxShadow } : {}),
  };
}

export function resolveCategoryOverlayCss(
  overlayHex: string,
  overlayOpacity: number,
  variant: "bottom" | "center" | "cinema" | "subtle" = "bottom"
): string | undefined {
  const alpha = Math.max(0, Math.min(0.92, Number.isFinite(overlayOpacity) ? overlayOpacity : 0));
  if (alpha <= 0) return undefined;

  if (variant === "center") {
    return hexToRgba(overlayHex, Math.min(0.78, alpha));
  }
  if (variant === "subtle") {
    return `linear-gradient(180deg, transparent 45%, ${hexToRgba(overlayHex, alpha * 0.75)} 100%)`;
  }
  if (variant === "cinema") {
    return `linear-gradient(to top, ${hexToRgba(overlayHex, Math.min(0.94, alpha + 0.22))} 0%, ${hexToRgba(overlayHex, alpha * 0.35)} 55%, ${hexToRgba(overlayHex, alpha * 0.5)} 100%)`;
  }
  return `linear-gradient(180deg, ${hexToRgba(overlayHex, alpha * 0.14)} 0%, transparent 40%, ${hexToRgba(overlayHex, Math.min(0.92, alpha + 0.25))} 100%)`;
}

export function resolveCategoryBadgeStyle(
  design: ResolvedCategoryDesign,
  itemBadgeColor?: string
): React.CSSProperties {
  const bg = itemBadgeColor || design.badgeBgColor;
  const color = itemBadgeColor ? readableTextColor(itemBadgeColor) : design.badgeTextColor;
  return { backgroundColor: bg, color };
}
