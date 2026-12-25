import React, { useEffect } from "react";
import type { CustomPageTheme } from "../../domains/seller/customPage.types";
import { readableTextColor } from "./sections/themeColorUtils";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import {
  type LockedThemePresetId,
  type ThemeColorSchemeId,
  resolveActiveLockedThemePreset,
} from "../../pages/Seller/StoreBuilder/constants/lockedThemePresets";
import { resolveUnifiedThemePreset } from "../../pages/Seller/StoreBuilder/constants/unifiedThemePresets";

export const GOOGLE_FONT_SPEC_MAP: Record<string, string> = {
  "Instrument Serif": "Instrument+Serif:ital@0;1",
  Manrope: "Manrope:wght@400;500;600;700",
  Montserrat: "Montserrat:wght@400;500;600;700",
  "DM Serif Display": "DM+Serif+Display:ital@0;1",
  Inter: "Inter:wght@400;500;600;700",
  Almarai: "Almarai:wght@400;700",
  "Plus Jakarta Sans": "Plus+Jakarta+Sans:wght@400;500;600;700",
  Archivo: "Archivo:wght@400;500;600;700",
  "Playfair Display": "Playfair+Display:ital,wght@0,500;0,600;0,700;1,400",
  "Cormorant Garamond": "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400",
  Outfit: "Outfit:wght@400;500;600;700",
  "DM Sans": "DM+Sans:wght@400;500;600;700",
  Cairo: "Cairo:wght@400;500;600;700",
  Amiri: "Amiri:ital,wght@0,400;0,700;1,400",
  "IBM Plex Sans Arabic": "IBM+Plex+Sans+Arabic:wght@400;500;600;700",
  Tajawal: "Tajawal:wght@400;500;700",
  "Reem Kufi": "Reem+Kufi:wght@500;600;700",
  "Aref Ruqaa": "Aref+Ruqaa:wght@400;700",
  Lora: "Lora:ital,wght@0,400;0,600;0,700;1,400",
  "Space Grotesk": "Space+Grotesk:wght@400;500;600;700",
  Fraunces: "Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,700;1,9..144,400",
  "Bodoni Moda": "Bodoni+Moda:ital,opsz,wght@0,6..96,600;0,6..96,700;1,6..96,400",
};

const OFFICIAL_ARABIC_FONTS = ["IBM Plex Sans Arabic", "Cairo", "Tajawal"] as const;
export type OfficialArabicFont = (typeof OFFICIAL_ARABIC_FONTS)[number];

export function resolveEffectiveDir(explicitDir?: "ltr" | "rtl"): "ltr" | "rtl" {
  if (explicitDir === "rtl" || explicitDir === "ltr") return explicitDir;
  if (typeof document !== "undefined" && document.documentElement?.dir === "rtl") return "rtl";
  return "ltr";
}

export function resolveArabicFontFamily(theme?: CustomPageTheme | null): OfficialArabicFont {
  const combined = `${theme?.bodyFontFamily || ""} ${theme?.headingFontFamily || ""} ${theme?.fontFamily || ""}`.toLowerCase();
  for (const arFont of OFFICIAL_ARABIC_FONTS) {
    if (combined.includes(arFont.toLowerCase())) return arFont;
  }
  return "IBM Plex Sans Arabic";
}

export function extractGoogleFontFamilies(
  theme?: CustomPageTheme | null,
  dir?: "ltr" | "rtl"
): string[] {
  if (!theme) return [];
  const rawSources = [
    theme.headingFontFamily,
    theme.bodyFontFamily,
    theme.fontFamily,
  ].filter((v): v is string => typeof v === "string" && v.trim().length > 0);

  const matched = new Set<string>();
  for (const raw of rawSources) {
    for (const fontName of Object.keys(GOOGLE_FONT_SPEC_MAP)) {
      if (raw.toLowerCase().includes(fontName.toLowerCase())) matched.add(fontName);
    }
  }
  if (resolveEffectiveDir(dir) === "rtl") {
    matched.add(resolveArabicFontFamily(theme));
  }
  return Array.from(matched);
}

/**
 * Charge dynamiquement par boutique uniquement les polices Google Fonts
 * sélectionnées pour le duo Titre / Corps (+ police Arabe officielle en mode RTL).
 */
export function useStoreFontLoader(
  theme?: CustomPageTheme | null,
  scopeId = "storefront",
  dir?: "ltr" | "rtl"
): void {
  const headingFont = theme?.headingFontFamily || "";
  const bodyFont = theme?.bodyFontFamily || "";
  const baseFont = theme?.fontFamily || "";
  const effectiveDir = resolveEffectiveDir(dir);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const families = extractGoogleFontFamilies(
      {
        headingFontFamily: headingFont || undefined,
        bodyFontFamily: bodyFont || undefined,
        fontFamily: baseFont || undefined,
      } as CustomPageTheme,
      effectiveDir
    );
    if (families.length === 0) return;

    const queryFamilies = families
      .map((name) => GOOGLE_FONT_SPEC_MAP[name])
      .filter(Boolean)
      .map((spec) => `family=${spec}`)
      .join("&");
    if (!queryFamilies) return;

    const linkId = `olmart-dynamic-store-fonts-${scopeId}`;
    const href = `https://fonts.googleapis.com/css2?${queryFamilies}&display=swap`;
    let linkEl = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!linkEl) {
      linkEl = document.createElement("link");
      linkEl.id = linkId;
      linkEl.rel = "stylesheet";
      document.head.appendChild(linkEl);
    }
    if (linkEl.href !== href) linkEl.href = href;
  }, [headingFont, bodyFont, baseFont, scopeId, effectiveDir]);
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
  const activeUnifiedPreset = resolveUnifiedThemePreset(theme);

  return {
    backgroundColor: canvas,
    color: textColor,
    fontFamily: bodyFont,
    fontSize: `${bodySizePx}px`,
    ...(effectiveDir === "rtl" ? { letterSpacing: "normal" } : {}),
    "--store-bg-60": canvas,
    "--store-surface-30": surface,
    "--store-accent-10": accent,
    "--store-scheme-light-bg": activeUnifiedPreset.schemes.light.bg,
    "--store-scheme-light-ink": activeUnifiedPreset.schemes.light.ink,
    "--store-scheme-sand-bg": activeUnifiedPreset.schemes.sand.bg,
    "--store-scheme-sand-ink": activeUnifiedPreset.schemes.sand.ink,
    "--store-scheme-dark-bg": activeUnifiedPreset.schemes.dark.bg,
    "--store-scheme-dark-ink": activeUnifiedPreset.schemes.dark.ink,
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
): { "data-theme": LockedThemePresetId; "data-scheme": ThemeColorSchemeId } {
  const preset = resolveActiveLockedThemePreset(theme);
  return {
    "data-theme": preset.id,
    "data-scheme": isDarkMode ? "dark" : "light",
  };
}
