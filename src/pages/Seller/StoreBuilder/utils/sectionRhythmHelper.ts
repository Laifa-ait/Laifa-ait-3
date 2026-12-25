import type { CustomPageSection, CustomPageTheme } from "../../../../domains/seller/customPage.types";
import { buildSchemeCssTokenPatch } from "../constants/unifiedThemePresets";

const EXCLUDED_FROM_RHYTHM_TYPES = new Set<string>([
  "hero_banner",
  "contact_footer",
  "return_policy",
  "announcement_bar",
]);

const RHYTHM_SEQUENCE: ReadonlyArray<"light" | "sand" | "light" | "dark"> = [
  "light",
  "sand",
  "light",
  "dark",
];

/**
 * Alternates surface schemes (light -> sand -> light -> dark) across compatible body
 * sections using semantic CSS theme tokens. Never modifies texts, images, or productIds.
 */
export function applyAutoSectionRhythm(
  sections: CustomPageSection[],
  theme?: CustomPageTheme
): CustomPageSection[] {
  let step = 0;
  return sections.map((sec) => {
    if (EXCLUDED_FROM_RHYTHM_TYPES.has(sec.type) || !sec.isVisible) {
      return sec;
    }
    const scheme = RHYTHM_SEQUENCE[step % RHYTHM_SEQUENCE.length];
    step += 1;
    const schemePatch = buildSchemeCssTokenPatch(theme, scheme);
    return {
      ...sec,
      styles: {
        ...(sec.styles || {}),
        ...schemePatch,
      },
    };
  });
}

export function detectActiveSurfaceScheme(
  styles?: CustomPageSection["styles"]
): "inherit" | "light" | "sand" | "dark" {
  const bg = String(styles?.backgroundColor || "").trim().toLowerCase();
  const cs = styles?.colorScheme;
  if (!bg && !cs) return "inherit";
  if (bg.includes("--store-scheme-dark-bg") || cs === "scheme_4") return "dark";
  if (bg.includes("--store-scheme-sand-bg") || cs === "scheme_2") return "sand";
  if (bg.includes("--store-scheme-light-bg") || cs === "scheme_1") return "light";
  return "inherit";
}

export function hasHardcodedSectionColorOverrides(sec?: CustomPageSection | null): boolean {
  if (!sec) return false;
  const styles = (sec.styles || {}) as Record<string, unknown>;
  const settings = (sec.settings || {}) as Record<string, unknown>;
  const styleKeys = [
    "backgroundColor", "textColor", "headingColor", "subtitleColor", "kickerColor",
    "cardBgColor", "cardTextColor", "cardBorderColor", "priceColor",
    "badgeBgColor", "badgeTextColor", "iconColor", "dividerColor",
    "sectionBorderColor", "buttonBgColor", "buttonTextColor", "buttonBorderColor",
  ];
  const settingKeys = [
    "ctaBgColor", "ctaTextColor", "ctaBorderColor", "badgeBgColor", "badgeTextColor",
    "cardAccentColor", "bannerBgColor", "bannerBgGradient", "bannerBorderColor",
    "titleColor", "subtitleColor",
  ];
  const isHex = (v: unknown) => typeof v === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v.trim());
  return styleKeys.some((k) => isHex(styles[k])) || settingKeys.some((k) => isHex(settings[k]));
}
