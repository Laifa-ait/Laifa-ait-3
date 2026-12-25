import {
  CustomPageSection,
  CustomPageTheme,
} from "../../../../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../constants/studioThemeDefaults";

export const DEFAULT_GLOBAL_DESIGN_SYSTEM: CustomPageTheme = {
  ...DEFAULT_MODERN_THEME,
};

function shouldStripColorValue(value: unknown, preserveSchemeTokens: boolean): boolean {
  if (!preserveSchemeTokens) return true;
  if (typeof value !== "string") return false;
  return !value.trim().toLowerCase().startsWith("var(--store-scheme-");
}

export function stripHardcodedSectionColors(
  sections: CustomPageSection[],
  options?: { preserveSchemeTokens?: boolean }
): CustomPageSection[] {
  const preserve = Boolean(options?.preserveSchemeTokens);
  return sections.map((sec) => {
    const rawSettings = { ...((sec.settings || {}) as Record<string, unknown>) };
    for (const key of SECTION_SETTING_COLOR_KEYS) {
      if (key in rawSettings && shouldStripColorValue(rawSettings[key], preserve)) {
        delete rawSettings[key];
      }
    }

    const rawStyles = { ...((sec.styles || {}) as Record<string, unknown>) };
    for (const key of SECTION_STYLE_COLOR_KEYS) {
      if (key in rawStyles && shouldStripColorValue(rawStyles[key], preserve)) {
        delete rawStyles[key];
      }
    }

    return {
      ...sec,
      settings: rawSettings as unknown as CustomPageSection["settings"],
      styles: rawStyles as CustomPageSection["styles"],
    };
  });
}

const SECTION_STYLE_COLOR_KEYS = [
  "backgroundColor",
  "textColor",
  "headingColor",
  "subtitleColor",
  "kickerColor",
  "cardBgColor",
  "cardTextColor",
  "cardBorderColor",
  "priceColor",
  "badgeBgColor",
  "badgeTextColor",
  "iconColor",
  "dividerColor",
  "sectionBorderColor",
  "buttonBgColor",
  "buttonTextColor",
  "buttonBorderColor",
] as const;

const SECTION_SETTING_COLOR_KEYS = [
  "ctaBgColor",
  "ctaTextColor",
  "ctaBorderColor",
  "badgeBgColor",
  "badgeTextColor",
  "cardAccentColor",
  "bannerBgColor",
  "bannerBgGradient",
  "bannerBorderColor",
  "titleColor",
  "subtitleColor",
] as const;

export function countSectionsWithColorOverrides(sections: CustomPageSection[]): number {
  return sections.filter((sec) => {
    const rawStyles = (sec.styles || {}) as Record<string, unknown>;
    const rawSettings = (sec.settings || {}) as Record<string, unknown>;
    const hasStyleOverride = SECTION_STYLE_COLOR_KEYS.some(
      (k) => typeof rawStyles[k] === "string" && String(rawStyles[k]).trim().length > 0
    );
    const hasSettingOverride = SECTION_SETTING_COLOR_KEYS.some(
      (k) => typeof rawSettings[k] === "string" && String(rawSettings[k]).trim().length > 0
    );
    return hasStyleOverride || hasSettingOverride;
  }).length;
}

export function buildUpdatedHeroPhotoPatch(
  heroSection: CustomPageSection | undefined,
  imageUrl: string
): Partial<CustomPageSection> | null {
  if (!heroSection) return null;
  const cur = (heroSection.settings || {}) as Record<string, unknown>;
  const cin = cur.cinematicConfig as Record<string, Record<string, unknown>> | undefined;
  const desktop = (cin?.responsive?.desktop as Record<string, unknown>) || {};
  const nextCin = cin
    ? {
        ...cin,
        image: { ...(cin.image || {}), src: imageUrl },
        responsive: { ...(cin.responsive || {}), desktop: { ...desktop, imageSrc: imageUrl } },
      }
    : undefined;
  return {
    settings: { ...cur, imageUrl, ...(nextCin ? { cinematicConfig: nextCin } : {}) } as unknown as CustomPageSection["settings"],
  };
}


