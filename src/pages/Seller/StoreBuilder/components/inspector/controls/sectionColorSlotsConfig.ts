import type { CustomPageSectionStyles, CustomPageTheme, HeroLayoutModelId } from "../../../../../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../../constants/studioThemeDefaults";
import { getHeroModelCapabilities } from "../../../constants/heroBannerModels";

export type SectionColorFieldKey =
  | "backgroundColor"
  | "sectionBorderColor"
  | "dividerColor"
  | "headingColor"
  | "subtitleColor"
  | "kickerColor"
  | "textColor"
  | "cardBgColor"
  | "cardTextColor"
  | "cardBorderColor"
  | "priceColor"
  | "badgeBgColor"
  | "badgeTextColor"
  | "iconColor"
  | "overlayColor"
  | "buttonBgColor"
  | "buttonTextColor"
  | "buttonBorderColor";

export interface ColorSlotItem {
  key: SectionColorFieldKey;
  label: string;
  fallback: string;
  heroSyncKey?: string;
}

export interface ColorSlotGroup {
  id: string;
  title: string;
  items: ColorSlotItem[];
}

const CARD_SECTIONS = new Set<string>([
  "promo_carousel", "featured_categories", "curated_collections", "new_arrivals", "featured_products",
  "best_sellers", "product_grid", "brand_story", "showcase_video", "lookbook_hotspots", "editorial_mosaic",
  "verified_reviews", "delivery_info", "return_policy", "faq_accordion", "contact_footer",
]);

export const PRICE_SECTIONS = new Set<string>([
  "hero_banner", "promo_carousel", "curated_collections", "new_arrivals",
  "featured_products", "best_sellers", "product_grid", "lookbook_hotspots", "delivery_info",
]);

const OVERLAY_SECTIONS = new Set<string>([
  "hero_banner", "promo_carousel", "featured_categories", "showcase_video", "editorial_mosaic",
]);

const BUTTON_SECTIONS = new Set<string>([
  "hero_banner", "promo_carousel", "curated_collections", "new_arrivals",
  "featured_products", "best_sellers", "product_grid", "brand_story", "showcase_video", "lookbook_hotspots",
]);

export function buildSectionColorGroups(
  sectionType: string | undefined,
  theme?: CustomPageTheme,
  settings?: Record<string, unknown>
): ColorSlotGroup[] {
  const isHero = sectionType === "hero_banner";
  const explicitHeroLayout =
    typeof settings?.heroLayout === "string" && settings.heroLayout.trim()
      ? (settings.heroLayout as HeroLayoutModelId)
      : undefined;
  const heroCaps = isHero && explicitHeroLayout ? getHeroModelCapabilities(explicitHeroLayout) : null;
  const hasCards = !sectionType || CARD_SECTIONS.has(sectionType);
  const hasPrices = !sectionType || PRICE_SECTIONS.has(sectionType);
  const hasOverlay = heroCaps ? heroCaps.supportsOverlayControls : !sectionType || OVERLAY_SECTIONS.has(sectionType);
  const hasBadges = heroCaps ? heroCaps.supportsBadgeAndSecondaryCta : true;
  const hasIcons = !isHero;
  const hasButtons = !sectionType || BUTTON_SECTIONS.has(sectionType);

  const primary = theme?.primaryColor || DEFAULT_MODERN_THEME.primaryColor;
  const secondary = theme?.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor;
  const accent = theme?.accentColor || primary;
  const surface = theme?.surfaceColor || DEFAULT_MODERN_THEME.surfaceColor || "#FFFFFF";
  const canvas = theme?.canvasColor || DEFAULT_MODERN_THEME.canvasColor || "#F8FAFC";
  const border = theme?.borderColor || DEFAULT_MODERN_THEME.borderColor || "#E2E8F0";

  const badgeGroupItems: ColorSlotItem[] = [
    ...(hasBadges
      ? [
          { key: "badgeBgColor" as const, label: "Fond des badges", fallback: primary, heroSyncKey: "badgeBgColor" },
          { key: "badgeTextColor" as const, label: "Texte des badges", fallback: "#FFFFFF", heroSyncKey: "badgeTextColor" },
        ]
      : []),
    ...(hasIcons ? [{ key: "iconColor" as const, label: "Icônes & étoiles", fallback: accent }] : []),
  ];

  return [
    {
      id: "surface",
      title: "1. Fond, Cadre & Séparateur",
      items: [
        { key: "backgroundColor", label: "Fond de la section", fallback: canvas, heroSyncKey: "bannerBgColor" },
        { key: "sectionBorderColor", label: "Bordure de la section", fallback: border, heroSyncKey: "bannerBorderColor" },
        { key: "dividerColor", label: "Séparateur bas", fallback: primary },
        ...(hasOverlay ? [{ key: "overlayColor" as const, label: "Voile photo / vidéo", fallback: "#090D16", heroSyncKey: "overlayColor" }] : []),
      ],
    },
    {
      id: "typography",
      title: "2. Titres, Surtitres & Textes",
      items: [
        { key: "headingColor", label: "Titre principal (H1/H2)", fallback: secondary, heroSyncKey: "titleColor" },
        { key: "subtitleColor", label: "Sous-titre", fallback: "#475467", heroSyncKey: "subtitleColor" },
        { key: "kickerColor", label: "Surtitre & soulignement", fallback: accent },
        { key: "textColor", label: "Texte courant", fallback: secondary },
      ],
    },
    ...(hasCards
      ? [
          {
            id: "cards",
            title: "3. Cartes, Blocs & Prix",
            items: [
              { key: "cardBgColor" as const, label: "Fond des cartes", fallback: surface },
              { key: "cardTextColor" as const, label: "Texte des cartes", fallback: secondary },
              { key: "cardBorderColor" as const, label: "Bordure des cartes", fallback: border },
              ...(hasPrices ? [{ key: "priceColor" as const, label: "Prix & tarifs (DA)", fallback: primary }] : []),
            ],
          },
        ]
      : []),
    ...(badgeGroupItems.length > 0
      ? [{ id: "badges", title: hasIcons ? "4. Badges & Icônes" : "4. Badges", items: badgeGroupItems }]
      : []),
    ...(hasButtons
      ? [
          {
            id: "buttons",
            title: "5. Boutons d'Action (CTA)",
            items: [
              { key: "buttonBgColor" as const, label: "Fond du bouton", fallback: primary, heroSyncKey: "ctaBgColor" },
              { key: "buttonTextColor" as const, label: "Texte du bouton", fallback: "#FFFFFF", heroSyncKey: "ctaTextColor" },
              { key: "buttonBorderColor" as const, label: "Bordure du bouton", fallback: primary, heroSyncKey: "ctaBorderColor" },
            ],
          },
        ]
      : []),
  ];
}

export type { CustomPageSectionStyles };
