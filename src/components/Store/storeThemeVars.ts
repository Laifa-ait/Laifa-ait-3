import React from "react";
import type { CustomPageTheme } from "../../domains/seller/customPage.types";
import { readableTextColor } from "./sections/themeColorUtils";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import {
  resolveUnifiedThemePreset,
  type UnifiedThemePresetId,
} from "../../pages/Seller/StoreBuilder/constants/unifiedThemePresets";
import type { ThemeColorSchemeId } from "../../pages/Seller/StoreBuilder/constants/lockedThemePresets";

const OFFICIAL_ARABIC_FONTS = ["IBM Plex Sans Arabic", "Cairo", "Tajawal"] as const;
export type OfficialArabicFont = (typeof OFFICIAL_ARABIC_FONTS)[number];

export function resolveEffectiveDir(explicitDir?: "ltr" | "rtl"): "ltr" | "rtl" {
  if (explicitDir === "rtl" || explicitDir === "ltr") return explicitDir;
  if (typeof document !== "undefined" && document.documentElement?.dir === "rtl") return "rtl";
  return "ltr";
}

const EXTENDED_ARABIC_FONTS = [
  ...OFFICIAL_ARABIC_FONTS,
  "Amiri",
  "Almarai",
  "Reem Kufi",
  "Aref Ruqaa",
  "Noto Sans Arabic",
] as const;

export function resolveArabicFontFamily(theme?: CustomPageTheme | null): string {
  const candidates = [theme?.bodyFontFamily, theme?.headingFontFamily, theme?.fontFamily];
  for (const candidate of candidates) {
    const lower = (candidate || "").toLowerCase();
    if (!lower) continue;
    for (const arFont of EXTENDED_ARABIC_FONTS) {
      if (lower.includes(arFont.toLowerCase())) return arFont;
    }
  }
  return "IBM Plex Sans Arabic";
}

export function resolveHeadingFontStack(theme?: CustomPageTheme | null, dir?: "ltr" | "rtl"): string {
  const base = theme?.headingFontFamily || theme?.fontFamily || "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif";
  if (resolveEffectiveDir(dir) === "rtl") {
    const ar = resolveArabicFontFamily(theme);
    return `'${ar}', 'Cairo', 'IBM Plex Sans Arabic', system-ui, sans-serif`;
  }
  return base;
}

export function resolveBodyFontStack(theme?: CustomPageTheme | null, dir?: "ltr" | "rtl"): string {
  const base = theme?.bodyFontFamily || theme?.fontFamily || "'DM Sans', 'Plus Jakarta Sans', system-ui, sans-serif";
  if (resolveEffectiveDir(dir) === "rtl") {
    const ar = resolveArabicFontFamily(theme);
    return `'${ar}', 'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif`;
  }
  return base;
}

function resolveBtnRadiusCss(buttonStyle: string, radiusPx: number): string {
  if (buttonStyle === "pill") return "999px";
  if (buttonStyle === "sharp") return "0px";
  return `${Math.min(12, Math.max(0, radiusPx))}px`;
}

function resolveCardShadowCss(cardShadow: string): string {
  switch (cardShadow) {
    case "sm": return "0 1px 2px 0 rgba(15, 23, 42, 0.06)";
    case "md": return "0 6px 16px -4px rgba(15, 23, 42, 0.10)";
    case "lg":
    case "xl": return "0 14px 32px -8px rgba(15, 23, 42, 0.14)";
    case "floating": return "0 20px 44px -12px rgba(15, 23, 42, 0.18)";
    case "glow": return "0 10px 28px -6px rgba(15, 23, 42, 0.22)";
    case "brutal": return "5px 5px 0px 0px var(--store-secondary, #1E293B)";
    case "none":
    default: return "none";
  }
}

export function buildStoreThemeCssVariables(
  theme: CustomPageTheme,
  isDarkMode = false,
  dir?: "ltr" | "rtl"
): React.CSSProperties & Record<`--${string}`, string> {
  const effectiveDir = resolveEffectiveDir(dir);
  const primary = theme.primaryColor || DEFAULT_MODERN_THEME.primaryColor;
  const secondary = isDarkMode ? "#F8FAFC" : theme.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor;
  const accent = theme.accentColor || primary;
  const canvas = isDarkMode ? "#0F172A" : theme.canvasColor || DEFAULT_MODERN_THEME.canvasColor;
  const surface = isDarkMode ? "#1E293B" : theme.surfaceColor || DEFAULT_MODERN_THEME.surfaceColor;
  const textColor = isDarkMode ? "#F8FAFC" : theme.textColor || secondary;
  const mutedTextColor = isDarkMode ? "#94A3B8" : theme.mutedTextColor || DEFAULT_MODERN_THEME.mutedTextColor || "#64748B";
  const borderColor = isDarkMode ? "#334155" : theme.borderColor || DEFAULT_MODERN_THEME.borderColor || "#E2E8F0";
  const buttonColor = theme.buttonColor || primary;
  const buttonTextColor = theme.buttonTextColor || readableTextColor(buttonColor);
  const badgeBgColor = theme.accentBadgeColor || accent || primary;
  const badgeTextColor = theme.badgeTextColor || readableTextColor(badgeBgColor);
  const priceColor = theme.priceColor || secondary;
  const headingFont = resolveHeadingFontStack(theme, effectiveDir);
  const bodyFont = resolveBodyFontStack(theme, effectiveDir);
  const radiusPx = typeof theme.borderRadiusPx === "number" ? theme.borderRadiusPx : DEFAULT_MODERN_THEME.borderRadiusPx;
  const spacingYPx = typeof theme.spacingYPx === "number" ? theme.spacingYPx : DEFAULT_MODERN_THEME.spacingYPx;
  const titleSizePx = typeof theme.titleFontSizePx === "number" ? theme.titleFontSizePx : DEFAULT_MODERN_THEME.titleFontSizePx;
  const bodySizePx = typeof theme.bodyFontSizePx === "number" ? theme.bodyFontSizePx : DEFAULT_MODERN_THEME.bodyFontSizePx;
  const headingWeight = typeof theme.headingFontWeight === "number" ? String(theme.headingFontWeight) : "700";
  const lineHeight = effectiveDir === "rtl" ? "1.45" : typeof theme.lineHeight === "number" ? String(theme.lineHeight) : "1.2";
  const buttonHeightPx = typeof theme.buttonHeightPx === "number" ? `${theme.buttonHeightPx}px` : "44px";
  const buttonStyle = theme.buttonStyle || "solid";
  const cardShadow = theme.cardShadow || "sm";
  const p = resolveUnifiedThemePreset(theme);

  return {
    backgroundColor: canvas,
    color: textColor,
    fontFamily: bodyFont,
    fontSize: `${bodySizePx}px`,
    ...(effectiveDir === "rtl" ? { letterSpacing: "normal" } : {}),
    "--store-bg-60": canvas,
    "--store-surface-30": surface,
    "--store-accent-10": accent,
    "--store-scheme-light-bg": p.schemes.light.bg,
    "--store-scheme-light-ink": p.schemes.light.ink,
    "--store-scheme-light-muted": p.schemes.light.muted,
    "--store-scheme-light-accent": p.schemes.light.accent,
    "--store-scheme-light-accent-text": p.schemes.light.accentText,
    "--store-scheme-sand-bg": p.schemes.sand.bg,
    "--store-scheme-sand-ink": p.schemes.sand.ink,
    "--store-scheme-sand-muted": p.schemes.sand.muted,
    "--store-scheme-sand-accent": p.schemes.sand.accent,
    "--store-scheme-sand-accent-text": p.schemes.sand.accentText,
    "--store-scheme-dark-bg": p.schemes.dark.bg,
    "--store-scheme-dark-ink": p.schemes.dark.ink,
    "--store-scheme-dark-muted": p.schemes.dark.muted,
    "--store-scheme-dark-accent": p.schemes.dark.accent,
    "--store-scheme-dark-accent-text": p.schemes.dark.accentText,
    "--store-primary": primary,
    "--store-secondary": secondary,
    "--store-accent": accent,
    "--store-canvas": canvas,
    "--store-surface": surface,
    "--store-text": textColor,
    "--store-muted-text": mutedTextColor,
    "--store-border": borderColor,
    "--store-btn-bg": buttonColor,
    "--store-btn-text": buttonTextColor,
    "--store-badge-bg": badgeBgColor,
    "--store-badge-text": badgeTextColor,
    "--store-price": priceColor,
    "--store-btn-height": buttonHeightPx,
    "--store-btn-style": buttonStyle,
    "--store-btn-radius": resolveBtnRadiusCss(buttonStyle, radiusPx),
    "--store-card-shadow": cardShadow,
    "--store-card-shadow-css": resolveCardShadowCss(cardShadow),
    "--store-border-radius": `${radiusPx}px`,
    "--store-spacing-y": `${spacingYPx}px`,
    "--store-title-size": `${titleSizePx}px`,
    "--store-body-size": `${bodySizePx}px`,
    "--store-heading-weight": headingWeight,
    "--store-line-height": lineHeight,
    "--store-font": bodyFont,
    "--store-font-heading": headingFont,
    "--store-font-body": bodyFont,
  };
}

export function resolveThemeDataAttributes(
  theme?: CustomPageTheme | null,
  isDarkMode = false
): { "data-theme": UnifiedThemePresetId; "data-scheme": ThemeColorSchemeId } {
  const preset = resolveUnifiedThemePreset(theme);
  return {
    "data-theme": preset.id,
    "data-scheme": isDarkMode ? "dark" : "light",
  };
}
