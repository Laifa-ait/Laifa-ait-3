import type { CustomPageTheme, StoreThemeSector } from "../../../../domains/seller/customPage.types";

export const STUDIO_MEDIA_ASSETS = {
  fashion: "/images/studio/fashion.jpg",
  tech: "/images/studio/tech.jpg",
  beauty: "/images/studio/beauty.jpg",
  interior: "/images/studio/interior.jpg",
  sport: "/images/studio/sport.jpg",
} as const;

export const SECTOR_STUDIO_IMAGE_MAP: Record<StoreThemeSector, string> = {
  mode: STUDIO_MEDIA_ASSETS.fashion,
  beaute: STUDIO_MEDIA_ASSETS.beauty,
  artisanat: STUDIO_MEDIA_ASSETS.interior,
  tech: STUDIO_MEDIA_ASSETS.tech,
  maison: STUDIO_MEDIA_ASSETS.interior,
  alimentation: STUDIO_MEDIA_ASSETS.interior,
  sport: STUDIO_MEDIA_ASSETS.sport,
  accessoires: STUDIO_MEDIA_ASSETS.fashion,
  enfants: STUDIO_MEDIA_ASSETS.fashion,
};

export const SECTOR_STORY_IMAGE_MAP: Record<StoreThemeSector, string> = {
  mode: STUDIO_MEDIA_ASSETS.interior,
  tech: STUDIO_MEDIA_ASSETS.sport,
  beaute: STUDIO_MEDIA_ASSETS.fashion,
  artisanat: STUDIO_MEDIA_ASSETS.beauty,
  maison: STUDIO_MEDIA_ASSETS.fashion,
  alimentation: STUDIO_MEDIA_ASSETS.beauty,
  sport: STUDIO_MEDIA_ASSETS.tech,
  accessoires: STUDIO_MEDIA_ASSETS.interior,
  enfants: STUDIO_MEDIA_ASSETS.interior,
};

export const DEFAULT_MODERN_SECTOR: StoreThemeSector = "mode";

export const DEFAULT_MODERN_THEME = {
  presetId: "atelier_couture",
  sector: DEFAULT_MODERN_SECTOR,
  primaryColor: "#141414",
  secondaryColor: "#141414",
  accentColor: "#8C6D46",
  canvasColor: "#FAF9F6",
  surfaceColor: "#FFFFFF",
  textColor: "#141414",
  mutedTextColor: "#57534E",
  borderColor: "#E6E1D6",
  buttonColor: "#141414",
  buttonTextColor: "#FAF9F6",
  buttonStyle: "sharp",
  buttonHeightPx: 44,
  priceColor: "#141414",
  accentBadgeColor: "#141414",
  badgeTextColor: "#FAF9F6",
  fontFamily: "'Manrope', 'IBM Plex Sans Arabic', sans-serif",
  headingFontFamily: "'Instrument Serif', 'IBM Plex Sans Arabic', serif",
  bodyFontFamily: "'Manrope', 'IBM Plex Sans Arabic', sans-serif",
  headingFontWeight: 400,
  borderRadiusPx: 0,
  spacingYPx: 40,
  titleFontSizePx: 44,
  bodyFontSizePx: 15,
  cardShadow: "none",
  surfaceTexture: "none",
  ambientLighting: "natural",
  cardMaterial: "solid-matte",
  frameShape: "sharp-couture",
  letterSpacing: -0.02,
  lineHeight: 1.06,
  headingAccentStyle: "accent-color",
  headingUnderlineStyle: "hairline",
} satisfies CustomPageTheme;

export const DEFAULT_EDITORIAL_SAMPLE_TITLE = "Collection Contemporaine";

export const STUDIO_FALLBACK_SVG_COLORS = {
  bg: "#F8FAFC",
  accent: "#E2E8F0",
  fg: "#0F172A",
} as const;

export function getSectorMediaAsset(sector?: StoreThemeSector | string): string {
  if (sector && sector in SECTOR_STUDIO_IMAGE_MAP) {
    return SECTOR_STUDIO_IMAGE_MAP[sector as StoreThemeSector];
  }
  return STUDIO_MEDIA_ASSETS.fashion;
}

export function getSectorStoryMediaAsset(sector?: StoreThemeSector | string): string {
  if (sector && sector in SECTOR_STORY_IMAGE_MAP) {
    return SECTOR_STORY_IMAGE_MAP[sector as StoreThemeSector];
  }
  return STUDIO_MEDIA_ASSETS.interior;
}
