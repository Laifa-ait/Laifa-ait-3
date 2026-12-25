import type { CustomPageTheme } from "../../../../domains/seller/customPage.types";
import type { LockedThemePreset, ThemeColorSchemeId, ThemeSchemeTokens } from "./lockedThemePresets";

export type UnifiedThemeDensity = "compact" | "balanced" | "editorial";

export type UnifiedThemePresetId =
  | "atelier_couture"
  | "maison_luxe"
  | "studio_moderne"
  | "conversion_pro"
  | "minimal_pure"
  | "onyx_luxury"
  | "botanical_studio"
  | "tech_cobalt";

export interface UnifiedThemePreset extends Omit<LockedThemePreset, "id"> {
  id: UnifiedThemePresetId;
  density: UnifiedThemeDensity;
  isDarkDefault?: boolean;
  schemes: Record<ThemeColorSchemeId, ThemeSchemeTokens>;
}

export const DENSITY_TO_SPACING_PX: Record<UnifiedThemeDensity, number> = {
  compact: 24,
  balanced: 36,
  editorial: 48,
};

export const RADIUS_SCALE_OPTIONS = [
  { id: "sharp", label: "Droit", px: 0 },
  { id: "subtle", label: "Subtil", px: 6 },
  { id: "rounded", label: "Arrondi", px: 12 },
] as const;

export const DENSITY_OPTIONS: ReadonlyArray<{ id: UnifiedThemeDensity; label: string; px: number }> = [
  { id: "compact", label: "Compacte", px: 24 },
  { id: "balanced", label: "Équilibrée", px: 36 },
  { id: "editorial", label: "Éditoriale", px: 48 },
];

export const UNIFIED_EXTRA_THEME_PRESETS: UnifiedThemePreset[] = [
  {
    id: "minimal_pure",
    nameFr: "Galerie Brute",
    nameAr: "معرض نقي",
    taglineFr: "Blanc craie • Encre carbone • Carmin Olmart",
    taglineAr: "أبيض طباشيري • حبر داكن • قرمزي أولمارت",
    headingFontLabel: "Plus Jakarta Sans",
    bodyFontLabel: "DM Sans",
    arabicFontLabel: "Cairo",
    density: "editorial",
    bg60: "#FFFFFF",
    surface30: "#F7F6F4",
    accent10: "#9F1239",
    ink: "#141414",
    muted: "#57534E",
    border: "#E5E2DC",
    theme: {
      presetId: "minimal_pure", sector: "mode",
      canvasColor: "#FFFFFF", surfaceColor: "#FFFFFF", borderColor: "#E5E2DC",
      primaryColor: "#9F1239", secondaryColor: "#141414", textColor: "#141414",
      mutedTextColor: "#57534E", accentColor: "#9F1239",
      accentBadgeColor: "#141414", badgeTextColor: "#FFFFFF",
      buttonColor: "#141414", buttonTextColor: "#FFFFFF", buttonStyle: "solid", buttonHeightPx: 44,
      priceColor: "#141414",
      fontFamily: "'DM Sans', 'Cairo', sans-serif",
      headingFontFamily: "'Plus Jakarta Sans', 'Cairo', sans-serif",
      bodyFontFamily: "'DM Sans', 'Cairo', sans-serif",
      headingFontWeight: 700, borderRadiusPx: 0, spacingYPx: 48,
      titleFontSizePx: 40, bodyFontSizePx: 15, cardShadow: "none",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "sharp-couture", letterSpacing: -0.025, lineHeight: 1.08,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#FFFFFF", surface: "#F7F6F4", ink: "#141414", muted: "#57534E", border: "#E5E2DC", accent: "#9F1239", accentText: "#FFFFFF" },
      sand: { bg: "#F4F1EC", surface: "#FFFFFF", ink: "#141414", muted: "#57534E", border: "#DFDAD0", accent: "#9F1239", accentText: "#FFFFFF" },
      dark: { bg: "#141414", surface: "#1F1E1E", ink: "#FFFFFF", muted: "#D4D0C8", border: "#322F2F", accent: "#FFFFFF", accentText: "#141414" },
    },
  },
  {
    id: "onyx_luxury",
    nameFr: "Onyx & Laiton",
    nameAr: "أونيكس ونحاس",
    taglineFr: "Obsidienne • Ivoire • Laiton brossé",
    taglineAr: "أوبسيديان داكن • عاجي • نحاس هادئ",
    headingFontLabel: "Playfair Display",
    bodyFontLabel: "Plus Jakarta Sans",
    arabicFontLabel: "IBM Plex Sans Arabic",
    density: "balanced",
    isDarkDefault: true,
    bg60: "#0B0D11",
    surface30: "#141820",
    accent10: "#C5A059",
    ink: "#F5F2EB",
    muted: "#B4BAC5",
    border: "#262D3B",
    theme: {
      presetId: "onyx_luxury", sector: "accessoires",
      canvasColor: "#0B0D11", surfaceColor: "#141820", borderColor: "#262D3B",
      primaryColor: "#C5A059", secondaryColor: "#F5F2EB", textColor: "#E5E7EB",
      mutedTextColor: "#B4BAC5", accentColor: "#C5A059",
      accentBadgeColor: "#C5A059", badgeTextColor: "#0B0D11",
      buttonColor: "#C5A059", buttonTextColor: "#0B0D11", buttonStyle: "solid", buttonHeightPx: 46,
      priceColor: "#E6C77B",
      fontFamily: "'Plus Jakarta Sans', 'IBM Plex Sans Arabic', sans-serif",
      headingFontFamily: "'Playfair Display', 'IBM Plex Sans Arabic', serif",
      bodyFontFamily: "'Plus Jakarta Sans', 'IBM Plex Sans Arabic', sans-serif",
      headingFontWeight: 600, borderRadiusPx: 6, spacingYPx: 36,
      titleFontSizePx: 40, bodyFontSizePx: 15, cardShadow: "floating",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "sharp-couture", letterSpacing: -0.01, lineHeight: 1.08,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#F5F2EB", surface: "#FFFFFF", ink: "#111318", muted: "#525866", border: "#DFD9CC", accent: "#7C5E22", accentText: "#FFFFFF" },
      sand: { bg: "#EAE4D7", surface: "#F5F2EB", ink: "#111318", muted: "#4C5260", border: "#D3CABB", accent: "#7C5E22", accentText: "#FFFFFF" },
      dark: { bg: "#0B0D11", surface: "#141820", ink: "#F5F2EB", muted: "#B4BAC5", border: "#262D3B", accent: "#C5A059", accentText: "#0B0D11" },
    },
  },
  {
    id: "botanical_studio",
    nameFr: "Herbier Nocturne",
    nameAr: "أعشاب الليل",
    taglineFr: "Vert forêt nuit • Craie douce • Sauge",
    taglineAr: "أخضر غابات عميق • أبيض ناعم • مريمية",
    headingFontLabel: "Playfair Display",
    bodyFontLabel: "DM Sans",
    arabicFontLabel: "IBM Plex Sans Arabic",
    density: "balanced",
    isDarkDefault: true,
    bg60: "#0C1F17",
    surface30: "#132B21",
    accent10: "#7CC6A1",
    ink: "#F2F4F1",
    muted: "#B6CEC2",
    border: "#244738",
    theme: {
      presetId: "botanical_studio", sector: "maison",
      canvasColor: "#0C1F17", surfaceColor: "#132B21", borderColor: "#244738",
      primaryColor: "#7CC6A1", secondaryColor: "#F2F4F1", textColor: "#E8EEEA",
      mutedTextColor: "#B6CEC2", accentColor: "#7CC6A1",
      accentBadgeColor: "#7CC6A1", badgeTextColor: "#0C1F17",
      buttonColor: "#7CC6A1", buttonTextColor: "#0C1F17", buttonStyle: "solid", buttonHeightPx: 44,
      priceColor: "#B7E4CC",
      fontFamily: "'DM Sans', 'IBM Plex Sans Arabic', sans-serif",
      headingFontFamily: "'Playfair Display', 'IBM Plex Sans Arabic', serif",
      bodyFontFamily: "'DM Sans', 'IBM Plex Sans Arabic', sans-serif",
      headingFontWeight: 600, borderRadiusPx: 12, spacingYPx: 36,
      titleFontSizePx: 40, bodyFontSizePx: 15, cardShadow: "none",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "soft-modern", letterSpacing: -0.01, lineHeight: 1.1,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#F4F7F4", surface: "#FFFFFF", ink: "#0C1F17", muted: "#445D51", border: "#D4E0D8", accent: "#1E4D38", accentText: "#FFFFFF" },
      sand: { bg: "#E7EEE9", surface: "#F4F7F4", ink: "#0C1F17", muted: "#3E564A", border: "#C8D8CE", accent: "#1E4D38", accentText: "#FFFFFF" },
      dark: { bg: "#0C1F17", surface: "#132B21", ink: "#F2F4F1", muted: "#B6CEC2", border: "#244738", accent: "#7CC6A1", accentText: "#0C1F17" },
    },
  },
  {
    id: "tech_cobalt",
    nameFr: "Cobalt Méditerranée",
    nameAr: "كوبالت متوسطي",
    taglineFr: "Blanc minéral • Encre nuit • Cobalt franc",
    taglineAr: "أبيض معدني • كحلي داكن • كوبالت صافي",
    headingFontLabel: "Plus Jakarta Sans",
    bodyFontLabel: "Inter",
    arabicFontLabel: "IBM Plex Sans Arabic",
    density: "compact",
    bg60: "#F5F7FA",
    surface30: "#FFFFFF",
    accent10: "#0B3D91",
    ink: "#0F172A",
    muted: "#475569",
    border: "#CBD5E1",
    theme: {
      presetId: "tech_cobalt", sector: "tech",
      canvasColor: "#F5F7FA", surfaceColor: "#FFFFFF", borderColor: "#CBD5E1",
      primaryColor: "#0B3D91", secondaryColor: "#0F172A", textColor: "#0F172A",
      mutedTextColor: "#475569", accentColor: "#0B3D91",
      accentBadgeColor: "#0B3D91", badgeTextColor: "#FFFFFF",
      buttonColor: "#0B3D91", buttonTextColor: "#FFFFFF", buttonStyle: "solid", buttonHeightPx: 44,
      priceColor: "#0B3D91",
      fontFamily: "'Inter', 'IBM Plex Sans Arabic', sans-serif",
      headingFontFamily: "'Plus Jakarta Sans', 'IBM Plex Sans Arabic', sans-serif",
      bodyFontFamily: "'Inter', 'IBM Plex Sans Arabic', sans-serif",
      headingFontWeight: 700, borderRadiusPx: 6, spacingYPx: 24,
      titleFontSizePx: 38, bodyFontSizePx: 15, cardShadow: "sm",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "soft-modern", letterSpacing: -0.02, lineHeight: 1.08,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#F5F7FA", surface: "#FFFFFF", ink: "#0F172A", muted: "#475569", border: "#CBD5E1", accent: "#0B3D91", accentText: "#FFFFFF" },
      sand: { bg: "#E9EEF5", surface: "#FFFFFF", ink: "#0F172A", muted: "#475569", border: "#C4CFE0", accent: "#0B3D91", accentText: "#FFFFFF" },
      dark: { bg: "#0B162C", surface: "#132240", ink: "#F8FAFC", muted: "#C2D0E8", border: "#263D69", accent: "#FFFFFF", accentText: "#0B162C" },
    },
  },
];

export const LEGACY_PRESET_FALLBACK_MAP: Record<string, UnifiedThemePresetId> = {
  feminine_silk: "maison_luxe",
  architect_minimal: "atelier_couture",
  paris_monolith: "studio_moderne",
  silk_atelier: "atelier_couture",
  neo_carbon: "onyx_luxury",
  emerald_gallery: "maison_luxe",
  organic_table: "maison_luxe",
  kinetic_sport: "onyx_luxury",
  horlogerie_prestige: "onyx_luxury",
  nordic_kids: "conversion_pro",
};

export function resolveDensityFromTheme(theme?: CustomPageTheme | null): UnifiedThemeDensity {
  const sp = typeof theme?.spacingYPx === "number" ? theme.spacingYPx : 36;
  if (sp <= 28) return "compact";
  if (sp >= 44) return "editorial";
  return "balanced";
}
