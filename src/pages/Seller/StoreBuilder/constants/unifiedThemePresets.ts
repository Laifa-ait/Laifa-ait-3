import type { CustomPageTheme } from "../../../../domains/seller/customPage.types";
import { LOCKED_THEME_PRESETS } from "./lockedThemePresets";
import {
  DENSITY_OPTIONS,
  DENSITY_TO_SPACING_PX,
  LEGACY_PRESET_FALLBACK_MAP,
  RADIUS_SCALE_OPTIONS,
  UNIFIED_EXTRA_THEME_PRESETS,
  resolveDensityFromTheme,
  type UnifiedThemeDensity,
  type UnifiedThemePreset,
  type UnifiedThemePresetId,
} from "./unifiedThemeExtraPresets";

export type { UnifiedThemeDensity, UnifiedThemePreset, UnifiedThemePresetId };
export { DENSITY_OPTIONS, DENSITY_TO_SPACING_PX, RADIUS_SCALE_OPTIONS, resolveDensityFromTheme };

const NORMALIZED_CORE_PRESETS: UnifiedThemePreset[] = LOCKED_THEME_PRESETS.map((preset) => {
  const isCoutureOrLuxe = preset.id === "atelier_couture" || preset.id === "maison_luxe";
  const isConversionPro = preset.id === "conversion_pro";
  const radiusPx = isConversionPro ? 6 : 0;
  const density: UnifiedThemeDensity = isConversionPro ? "balanced" : "editorial";
  const conversionAccent = "#047857";
  return {
    ...preset,
    id: preset.id,
    density,
    ...(isConversionPro ? { accent10: conversionAccent } : {}),
    schemes: isConversionPro
      ? {
          light: { ...preset.schemes.light, accent: conversionAccent, accentText: "#FFFFFF" },
          sand: { ...preset.schemes.sand, accent: conversionAccent, accentText: "#FFFFFF" },
          dark: { ...preset.schemes.dark, accent: conversionAccent, accentText: "#FFFFFF" },
        }
      : preset.schemes,
    theme: {
      ...preset.theme,
      ...(isConversionPro
        ? { primaryColor: conversionAccent, accentColor: conversionAccent, accentBadgeColor: conversionAccent }
        : {}),
      buttonStyle: "solid",
      cardShadow: isCoutureOrLuxe ? "none" : "sm",
      borderRadiusPx: radiusPx,
      spacingYPx: DENSITY_TO_SPACING_PX[density],
      surfaceTexture: "none",
      ambientLighting: "natural",
      cardMaterial: "solid-matte",
    },
  };
});

/**
 * Registre maître unique des 8 directions artistiques officielles Olmart.
 * Chaque direction respecte la règle 60/30/10, les 3 schémas (light/sand/dark) WCAG AA,
 * un duo de polices Latin (2 max) + 1 police Arabe officielle (IBM Plex Sans Arabic / Cairo / Tajawal).
 */
export const UNIFIED_THEME_PRESETS: UnifiedThemePreset[] = [
  ...NORMALIZED_CORE_PRESETS,
  ...UNIFIED_EXTRA_THEME_PRESETS,
];

export const UNIFIED_THEME_PRESET_MAP: Record<UnifiedThemePresetId, UnifiedThemePreset> =
  UNIFIED_THEME_PRESETS.reduce(
    (acc, preset) => {
      acc[preset.id] = preset;
      return acc;
    },
    {} as Record<UnifiedThemePresetId, UnifiedThemePreset>
  );

export function resolveUnifiedThemePreset(theme?: CustomPageTheme | null): UnifiedThemePreset {
  const rawId = (theme?.presetId || "").trim();
  if (rawId in UNIFIED_THEME_PRESET_MAP) {
    return UNIFIED_THEME_PRESET_MAP[rawId as UnifiedThemePresetId];
  }
  const mappedLegacyId = LEGACY_PRESET_FALLBACK_MAP[rawId];
  if (mappedLegacyId && mappedLegacyId in UNIFIED_THEME_PRESET_MAP) {
    return UNIFIED_THEME_PRESET_MAP[mappedLegacyId];
  }
  const canvas = (theme?.canvasColor || "").toLowerCase();
  if (canvas === "#0b0d11" || canvas === "#0e1117" || canvas === "#0a0e14") {
    return UNIFIED_THEME_PRESET_MAP.onyx_luxury;
  }
  if (canvas === "#0c1f17") return UNIFIED_THEME_PRESET_MAP.botanical_studio;
  if (canvas === "#f5f2ed") return UNIFIED_THEME_PRESET_MAP.maison_luxe;
  if (canvas === "#faf9f6") return UNIFIED_THEME_PRESET_MAP.atelier_couture;
  if (canvas === "#f5f7fa") return UNIFIED_THEME_PRESET_MAP.tech_cobalt;
  const accent = (theme?.accentColor || "").toLowerCase();
  if (accent === "#9f1239") return UNIFIED_THEME_PRESET_MAP.minimal_pure;
  if (accent === "#047857" || accent === "#059669") return UNIFIED_THEME_PRESET_MAP.conversion_pro;
  if (accent === "#0b3d91") return UNIFIED_THEME_PRESET_MAP.tech_cobalt;
  if (accent === "#1e293b") return UNIFIED_THEME_PRESET_MAP.studio_moderne;
  return UNIFIED_THEME_PRESET_MAP.atelier_couture;
}

export function buildSchemeCssTokenPatch(
  theme: CustomPageTheme | undefined,
  scheme: "inherit" | "light" | "sand" | "dark"
) {
  if (scheme === "inherit") {
    return {
      colorScheme: undefined,
      backgroundColor: undefined,
      textColor: undefined,
      headingColor: undefined,
      subtitleColor: undefined,
      buttonBgColor: undefined,
      buttonTextColor: undefined,
    };
  }
  const preset = resolveUnifiedThemePreset(theme);
  const tokens = preset.schemes[scheme];
  const colorSchemeMap = { light: "scheme_1", sand: "scheme_2", dark: "scheme_4" } as const;
  return {
    colorScheme: colorSchemeMap[scheme],
    backgroundColor: `var(--store-scheme-${scheme}-bg, ${tokens.bg})`,
    textColor: `var(--store-scheme-${scheme}-ink, ${tokens.ink})`,
    headingColor: `var(--store-scheme-${scheme}-ink, ${tokens.ink})`,
    subtitleColor: `var(--store-scheme-${scheme}-muted, ${tokens.muted})`,
    buttonBgColor: `var(--store-scheme-${scheme}-accent, ${tokens.accent})`,
    buttonTextColor: `var(--store-scheme-${scheme}-accent-text, ${tokens.accentText})`,
  };
}
