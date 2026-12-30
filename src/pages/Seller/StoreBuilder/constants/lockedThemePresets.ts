import type { CustomPageTheme } from "../../../../domains/seller/customPage.types";

export type LockedThemePresetId =
  | "atelier_couture"
  | "maison_luxe"
  | "studio_moderne"
  | "conversion_pro";

export type ThemeColorSchemeId = "light" | "sand" | "dark";

export interface ThemeSchemeTokens {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
}

export interface LockedThemePreset {
  id: LockedThemePresetId;
  nameFr: string;
  nameAr: string;
  taglineFr: string;
  taglineAr: string;
  headingFontLabel: string;
  bodyFontLabel: string;
  arabicFontLabel: string;
  bg60: string;
  surface30: string;
  accent10: string;
  ink: string;
  muted: string;
  border: string;
  theme: CustomPageTheme;
  schemes: Record<ThemeColorSchemeId, ThemeSchemeTokens>;
}

export const LOCKED_THEME_PRESETS: LockedThemePreset[] = [
  {
    id: "atelier_couture",
    nameFr: "Atelier Couture",
    nameAr: "أتيليه كوتور",
    taglineFr: "Ivoire chaud • Encre noire • Bronze discret",
    taglineAr: "عاجي دافئ • حبر أسود • برونز هادئ",
    headingFontLabel: "Instrument Serif",
    bodyFontLabel: "Manrope",
    arabicFontLabel: "IBM Plex Sans Arabic",
    bg60: "#FAF9F6",
    surface30: "#F2EFE9",
    accent10: "#8C6D46",
    ink: "#141414",
    muted: "#57534E",
    border: "#E6E1D6",
    theme: {
      presetId: "atelier_couture", sector: "mode",
      canvasColor: "#FAF9F6", surfaceColor: "#FFFFFF", borderColor: "#E6E1D6",
      primaryColor: "#141414", secondaryColor: "#141414", textColor: "#141414",
      mutedTextColor: "#57534E", accentColor: "#8C6D46",
      accentBadgeColor: "#141414", badgeTextColor: "#FAF9F6",
      buttonColor: "#141414", buttonTextColor: "#FAF9F6", buttonStyle: "sharp", buttonHeightPx: 44,
      priceColor: "#141414",
      fontFamily: "'Manrope', 'IBM Plex Sans Arabic', sans-serif",
      headingFontFamily: "'Instrument Serif', 'IBM Plex Sans Arabic', serif",
      bodyFontFamily: "'Manrope', 'IBM Plex Sans Arabic', sans-serif",
      headingFontWeight: 400, borderRadiusPx: 0, spacingYPx: 40,
      titleFontSizePx: 44, bodyFontSizePx: 15, cardShadow: "none",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "sharp-couture", letterSpacing: -0.02, lineHeight: 1.06,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#FAF9F6", surface: "#FFFFFF", ink: "#141414", muted: "#57534E", border: "#E6E1D6", accent: "#8C6D46", accentText: "#FFFFFF" },
      sand: { bg: "#EFEAE1", surface: "#FAF9F6", ink: "#141414", muted: "#57534E", border: "#DDD5C7", accent: "#141414", accentText: "#FAF9F6" },
      dark: { bg: "#141414", surface: "#1F1E1C", ink: "#FAF9F6", muted: "#C7C2B8", border: "#2E2C28", accent: "#FAF9F6", accentText: "#141414" },
    },
  },
  {
    id: "maison_luxe",
    nameFr: "Maison Luxe",
    nameAr: "دار الفخامة",
    taglineFr: "Pierre sable • Ébène • Vert forêt profond",
    taglineAr: "حجر رملي • أبنوس • أخضر غابات عميق",
    headingFontLabel: "Cormorant Garamond",
    bodyFontLabel: "Montserrat",
    arabicFontLabel: "IBM Plex Sans Arabic",
    bg60: "#F5F2ED",
    surface30: "#EAE5DC",
    accent10: "#1E3A2F",
    ink: "#1C1917",
    muted: "#57534E",
    border: "#DED7CB",
    theme: {
      presetId: "maison_luxe", sector: "mode",
      canvasColor: "#F5F2ED", surfaceColor: "#FAF8F4", borderColor: "#DED7CB",
      primaryColor: "#1E3A2F", secondaryColor: "#1C1917", textColor: "#1C1917",
      mutedTextColor: "#57534E", accentColor: "#1E3A2F",
      accentBadgeColor: "#1E3A2F", badgeTextColor: "#F5F2ED",
      buttonColor: "#1E3A2F", buttonTextColor: "#F5F2ED", buttonStyle: "sharp", buttonHeightPx: 44,
      priceColor: "#1C1917",
      fontFamily: "'Montserrat', 'IBM Plex Sans Arabic', sans-serif",
      headingFontFamily: "'Cormorant Garamond', 'IBM Plex Sans Arabic', serif",
      bodyFontFamily: "'Montserrat', 'IBM Plex Sans Arabic', sans-serif",
      headingFontWeight: 500, borderRadiusPx: 0, spacingYPx: 42,
      titleFontSizePx: 46, bodyFontSizePx: 14, cardShadow: "none",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "sharp-couture", letterSpacing: -0.015, lineHeight: 1.05,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#F5F2ED", surface: "#FFFFFF", ink: "#1C1917", muted: "#57534E", border: "#DED7CB", accent: "#1E3A2F", accentText: "#F5F2ED" },
      sand: { bg: "#E9E3D8", surface: "#F5F2ED", ink: "#1C1917", muted: "#524E48", border: "#D4CBB9", accent: "#1E3A2F", accentText: "#F5F2ED" },
      dark: { bg: "#16241E", surface: "#1E3A2F", ink: "#F5F2ED", muted: "#C6D3CC", border: "#2B4A3D", accent: "#F5F2ED", accentText: "#16241E" },
    },
  },
  {
    id: "studio_moderne",
    nameFr: "Studio Moderne",
    nameAr: "استوديو عصري",
    taglineFr: "Blanc pur • Encre carbone • Ardoise froide",
    taglineAr: "أبيض نقي • فحم داكن • أردوازي",
    headingFontLabel: "DM Serif Display",
    bodyFontLabel: "DM Sans",
    arabicFontLabel: "Cairo",
    bg60: "#FFFFFF",
    surface30: "#F4F5F7",
    accent10: "#1E293B",
    ink: "#0A0A0A",
    muted: "#52525B",
    border: "#E4E4E7",
    theme: {
      presetId: "studio_moderne", sector: "mode",
      canvasColor: "#FFFFFF", surfaceColor: "#FFFFFF", borderColor: "#E4E4E7",
      primaryColor: "#1E293B", secondaryColor: "#0A0A0A", textColor: "#0A0A0A",
      mutedTextColor: "#52525B", accentColor: "#1E293B",
      accentBadgeColor: "#0A0A0A", badgeTextColor: "#FFFFFF",
      buttonColor: "#0A0A0A", buttonTextColor: "#FFFFFF", buttonStyle: "solid", buttonHeightPx: 44,
      priceColor: "#0A0A0A",
      fontFamily: "'DM Sans', 'Cairo', sans-serif",
      headingFontFamily: "'DM Serif Display', 'Cairo', serif",
      bodyFontFamily: "'DM Sans', 'Cairo', sans-serif",
      headingFontWeight: 400, borderRadiusPx: 4, spacingYPx: 40,
      titleFontSizePx: 42, bodyFontSizePx: 15, cardShadow: "none",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "soft-modern", letterSpacing: -0.02, lineHeight: 1.08,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#FFFFFF", surface: "#F8FAFC", ink: "#0A0A0A", muted: "#52525B", border: "#E4E4E7", accent: "#1E293B", accentText: "#FFFFFF" },
      sand: { bg: "#F1F5F9", surface: "#FFFFFF", ink: "#0F172A", muted: "#475569", border: "#CBD5E1", accent: "#1E293B", accentText: "#FFFFFF" },
      dark: { bg: "#0A0A0A", surface: "#18181B", ink: "#FFFFFF", muted: "#CBD5E1", border: "#27272A", accent: "#FFFFFF", accentText: "#0A0A0A" },
    },
  },
  {
    id: "conversion_pro",
    nameFr: "Conversion Pro",
    nameAr: "تحويل برو",
    taglineFr: "Blanc net • Encre ardoise • Émeraude unique",
    taglineAr: "أبيض صافي • حبر أردوازي • زمردي موحد",
    headingFontLabel: "Manrope",
    bodyFontLabel: "Inter",
    arabicFontLabel: "Tajawal",
    bg60: "#FFFFFF",
    surface30: "#F8FAFC",
    accent10: "#047857",
    ink: "#0F172A",
    muted: "#475569",
    border: "#E2E8F0",
    theme: {
      presetId: "conversion_pro", sector: "mode",
      canvasColor: "#FFFFFF", surfaceColor: "#FFFFFF", borderColor: "#E2E8F0",
      primaryColor: "#047857", secondaryColor: "#0F172A", textColor: "#0F172A",
      mutedTextColor: "#475569", accentColor: "#047857",
      accentBadgeColor: "#047857", badgeTextColor: "#FFFFFF",
      buttonColor: "#0F172A", buttonTextColor: "#FFFFFF", buttonStyle: "solid", buttonHeightPx: 46,
      priceColor: "#0F172A",
      fontFamily: "'Inter', 'Tajawal', sans-serif",
      headingFontFamily: "'Manrope', 'Tajawal', sans-serif",
      bodyFontFamily: "'Inter', 'Tajawal', sans-serif",
      headingFontWeight: 700, borderRadiusPx: 8, spacingYPx: 36,
      titleFontSizePx: 40, bodyFontSizePx: 15, cardShadow: "none",
      surfaceTexture: "none", ambientLighting: "natural", cardMaterial: "solid-matte",
      frameShape: "soft-modern", letterSpacing: -0.025, lineHeight: 1.1,
      headingAccentStyle: "accent-color", headingUnderlineStyle: "hairline",
    },
    schemes: {
      light: { bg: "#FFFFFF", surface: "#F8FAFC", ink: "#0F172A", muted: "#475569", border: "#E2E8F0", accent: "#047857", accentText: "#FFFFFF" },
      sand: { bg: "#F1F5F4", surface: "#FFFFFF", ink: "#0F172A", muted: "#475569", border: "#D1DDD9", accent: "#047857", accentText: "#FFFFFF" },
      dark: { bg: "#0F172A", surface: "#1E293B", ink: "#FFFFFF", muted: "#CBD5E1", border: "#334155", accent: "#047857", accentText: "#FFFFFF" },
    },
  },
];

export const LOCKED_THEME_PRESET_MAP: Record<LockedThemePresetId, LockedThemePreset> = {
  atelier_couture: LOCKED_THEME_PRESETS[0],
  maison_luxe: LOCKED_THEME_PRESETS[1],
  studio_moderne: LOCKED_THEME_PRESETS[2],
  conversion_pro: LOCKED_THEME_PRESETS[3],
};

export function resolveActiveLockedThemePreset(theme?: CustomPageTheme | null): LockedThemePreset {
  const id = theme?.presetId;
  if (id && id in LOCKED_THEME_PRESET_MAP) {
    return LOCKED_THEME_PRESET_MAP[id as LockedThemePresetId];
  }
  const canvas = (theme?.canvasColor || "").toLowerCase();
  if (canvas === "#f5f2ed") return LOCKED_THEME_PRESET_MAP.maison_luxe;
  if (canvas === "#faf9f6") return LOCKED_THEME_PRESET_MAP.atelier_couture;
  const accent = (theme?.accentColor || "").toLowerCase();
  if (accent === "#047857" || accent === "#059669") return LOCKED_THEME_PRESET_MAP.conversion_pro;
  if (accent === "#1e293b") return LOCKED_THEME_PRESET_MAP.studio_moderne;
  return LOCKED_THEME_PRESET_MAP.atelier_couture;
}

export function resolveThemeSchemeTokens(
  theme?: CustomPageTheme | null,
  scheme: ThemeColorSchemeId = "light"
): ThemeSchemeTokens {
  const preset = resolveActiveLockedThemePreset(theme);
  return preset.schemes[scheme] || preset.schemes.light;
}
