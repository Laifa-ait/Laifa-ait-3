import type { ComponentData } from "@puckeditor/core";
import type {
  CustomPageSectionType,
  EditorialMosaicTile,
  FaqItem,
  StoreThemeSector,
} from "../../../../../domains/seller/customPage.types";
import { buildSectorAwareSectionDefaults } from "../../constants/sectorCoherenceDefaults";
import { DEFAULT_MODERN_SECTOR, getSectorMediaAsset } from "../../constants/studioThemeDefaults";
import { OLMART_PUCK_SCHEMA_VERSION } from "../puck.types";

export const DEFAULT_PRESET_FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Comment fonctionne la livraison vers les 69 wilayas ?",
    answer: "Expédition suivie vers les 69 wilayas en 24h à 72h, en bureau Stop-Desk ou à domicile.",
  },
  {
    question: "Puis-je payer à la réception de ma commande ?",
    answer: "Oui, le paiement à la livraison (espèces à la réception) est disponible partout en Algérie.",
  },
  {
    question: "Comment effectuer un échange ou un retour ?",
    answer: "Contactez notre boutique sous 14 jours avec votre reçu pour organiser un échange simple.",
  },
];

export function buildDefaultMosaicTiles(seedId: string, sector: StoreThemeSector): EditorialMosaicTile[] {
  const cover = getSectorMediaAsset(sector);
  return [
    {
      id: `tile_1_${seedId}`,
      kicker: "Capsule",
      title: "Silhouette de saison",
      subtitle: "Coupes contemporaines et matières durables.",
      imageUrl: cover,
      ctaText: "Découvrir",
      link: "#catalogue",
    },
    {
      id: `tile_2_${seedId}`,
      kicker: "Atelier",
      title: "Détails & finitions",
      subtitle: "Sélection contrôlée avant expédition.",
      imageUrl: cover,
      ctaText: "Voir plus",
      link: "#catalogue",
    },
    {
      id: `tile_3_${seedId}`,
      kicker: "Essentiels",
      title: "Pièces favorites",
      subtitle: "Livraison rapide vers les 69 wilayas.",
      imageUrl: cover,
      ctaText: "Explorer",
      link: "#catalogue",
    },
  ];
}

export function makeRichBlock(
  id: string,
  kicker: string,
  heading: string,
  body: string,
  ctaLabel: string
): ComponentData {
  return {
    type: "RichEditorialText",
    props: {
      id,
      kicker,
      heading,
      body,
      ctaLabel,
      ctaUrl: "#catalogue",
      featuredProductIds: [],
      mediaFocalPosition: "center",
      visibility: { textAlign: "left" },
    },
  };
}

export function makeDomainBlock(
  type: string,
  id: string,
  sectionType: CustomPageSectionType,
  title: string,
  settings: Record<string, unknown> = {},
  order = 0,
  sector: StoreThemeSector = DEFAULT_MODERN_SECTOR
): ComponentData {
  const coherentDefaults = buildSectorAwareSectionDefaults(sectionType, {}, sector);
  const extraDefaults: Record<string, unknown> = {};
  if (sectionType === "faq_accordion" && !Array.isArray(settings.items)) {
    extraDefaults.items = DEFAULT_PRESET_FAQ_ITEMS.map((item) => ({ ...item }));
  }
  if (sectionType === "editorial_mosaic" && !Array.isArray(settings.tiles)) {
    extraDefaults.tiles = buildDefaultMosaicTiles(id, sector);
  }
  if (sectionType === "verified_reviews") {
    extraDefaults.title = title;
    extraDefaults.maxReviews = 6;
    extraDefaults.filterMinRating = 4;
  }
  return {
    type,
    props: {
      id,
      sectionType,
      title,
      isVisible: true,
      isLocked: false,
      order,
      settings: {
        ...coherentDefaults,
        ...extraDefaults,
        ...settings,
      },
      schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
    },
  };
}
