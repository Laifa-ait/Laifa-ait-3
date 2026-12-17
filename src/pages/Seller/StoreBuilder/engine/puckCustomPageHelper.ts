import type { ComponentData } from "@puckeditor/core";
import type { StoreCustomPageItem } from "../../../../domains/seller/customPage.types";
import {
  OLMART_PUCK_SCHEMA_VERSION,
  OLMART_STUDIO_VERSION,
  type OlmartPuckData,
} from "./puck.types";
import { sanitizeOlmartPuckData } from "./puck.data";
import { isValidOlmartPuckDataStructure } from "./puck.migrations";
import { normalizeLegacyOrRichHtml } from "../../../../security/puckRichTextSanitizer";

/**
 * Construit automatiquement une arborescence Puck Studio 3.1 à partir d'une page
 * personnalisée/campagne legacy (rétrocompatibilité v3 → 3.1 sans rupture).
 */
export function buildInitialPuckDataForCustomPage(
  page: StoreCustomPageItem,
  shopName?: string
): OlmartPuckData {
  const safeId = (page.id || page.slug || "page").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28) || "page";
  const subtitleHtml = page.subtitle?.trim()
    ? normalizeLegacyOrRichHtml(page.subtitle)
    : "<p>Personnalisez cette page campagne avec des blocs multi-colonnes, du texte riche et vos produits en direct.</p>";

  const blocks: ComponentData[] = [
    {
      type: "SectionContainer",
      props: {
        id: `cp_hero_${safeId}`,
        label: `En-tête · ${page.title || "Campagne"}`,
        maxWidth: "contained",
        paddingY: "md",
        paddingX: "md",
        backgroundColor: "#F8FAFC",
        borderRadius: "lg",
        visibility: {},
        children: [
          {
            type: "RichEditorialText",
            props: {
              id: `cp_edit_${safeId}`,
              kicker: page.templateId === "collection" ? "Collection Spéciale" : "Page Boutique",
              heading: page.title || "Nouvelle page campagne",
              body: subtitleHtml,
              ctaLabel: "Voir les produits",
              ctaUrl: "#catalogue",
              mediaUrl: page.bannerUrl || "",
              featuredProductIds: Array.isArray(page.productIds) ? page.productIds.slice(0, 4) : [],
              visibility: { textAlign: "left" },
            },
          },
        ],
      },
    },
  ];

  if (page.templateId === "faq") {
    blocks.push({
      type: "FaqAccordionBlock",
      props: {
        id: `cp_faq_${safeId}`,
        sectionType: "faq_accordion",
        title: "Questions fréquentes",
        isVisible: true,
        isLocked: false,
        order: 1,
        settings: {},
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
      },
    });
  } else if (page.templateId === "contact") {
    blocks.push({
      type: "ContactFooterBlock",
      props: {
        id: `cp_contact_${safeId}`,
        sectionType: "contact_footer",
        title: "Nous contacter",
        isVisible: true,
        isLocked: false,
        order: 1,
        settings: {},
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
      },
    });
  } else if (page.templateId === "editorial" || page.templateId === "policy") {
    blocks.push({
      type: "BrandStoryBlock",
      props: {
        id: `cp_story_${safeId}`,
        sectionType: "brand_story",
        title: "Notre histoire",
        isVisible: true,
        isLocked: false,
        order: 1,
        settings: {},
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
      },
    });
  } else {
    blocks.push({
      type: "FeaturedProductsBlock",
      props: {
        id: `cp_prods_${safeId}`,
        sectionType: "featured_products",
        title: page.title || "Sélection de la campagne",
        isVisible: true,
        isLocked: false,
        order: 1,
        settings: {
          selectionMode: Array.isArray(page.productIds) && page.productIds.length > 0 ? "manual" : "auto",
          productIds: Array.isArray(page.productIds) ? page.productIds : [],
          maxItems: 8,
        },
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
      },
    });
  }

  return {
    root: {
      props: {
        title: page.title || shopName || "Page Olmart",
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
        studioVersion: OLMART_STUDIO_VERSION,
        pageSlug: page.slug,
      },
    },
    content: blocks as OlmartPuckData["content"],
  };
}

/**
 * Résout l'arbre Puck actif pour une page secondaire/campagne.
 */
export function resolveCustomPagePuckData(
  page: StoreCustomPageItem,
  shopName?: string
): OlmartPuckData {
  if (
    isValidOlmartPuckDataStructure(page.puckData) &&
    page.puckData.content.length > 0
  ) {
    return sanitizeOlmartPuckData(page.puckData, page.title || shopName);
  }
  return buildInitialPuckDataForCustomPage(page, shopName);
}
