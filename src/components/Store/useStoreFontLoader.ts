import { useEffect } from "react";
import type { CustomPageTheme } from "../../domains/seller/customPage.types";
import {
  resolveArabicFontFamily,
  resolveBodyFontStack,
  resolveEffectiveDir,
  resolveHeadingFontStack,
  buildStoreThemeCssVariables,
  resolveThemeDataAttributes,
  type OfficialArabicFont,
} from "./storeThemeVars";

export {
  resolveArabicFontFamily,
  resolveBodyFontStack,
  resolveEffectiveDir,
  resolveHeadingFontStack,
  buildStoreThemeCssVariables,
  resolveThemeDataAttributes,
  type OfficialArabicFont,
};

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
  "Noto Sans Arabic": "Noto+Sans+Arabic:wght@400;500;600;700",
  Lora: "Lora:ital,wght@0,400;0,600;0,700;1,400",
  "Space Grotesk": "Space+Grotesk:wght@400;500;600;700",
  Fraunces: "Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,700;1,9..144,400",
  "Bodoni Moda": "Bodoni+Moda:ital,opsz,wght@0,6..96,600;0,6..96,700;1,6..96,400",
};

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
