import { makeDomainBlock, makeRichBlock } from "./puckPresetBuilders";
import type { OlmartMultiColumnPreset } from "./puckPresets31";

export const OLMART_PUCK_PRESETS_EXTRA: readonly OlmartMultiColumnPreset[] = [
  {
    id: "lookbook-editorial-50-50",
    label: "Lookbook Éditorial 50/50",
    sector: "Mode & Luxe",
    layoutHint: "2",
    description: "Composition équilibrée 50/50 : histoire de collection et vitrine mosaïque",
    buildBlock: (seedId, sector = "mode") => ({
      type: "SectionContainer",
      props: {
        id: `preset_lb50_${seedId}`,
        label: "Lookbook Éditorial 50/50",
        maxWidth: "contained",
        paddingY: "lg",
        paddingX: "md",
        backgroundColor: "var(--store-scheme-light-bg, var(--store-surface, #FFFFFF))",
        borderRadius: "none",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_lb50_${seedId}`,
            columns: "2",
            gap: "lg",
            verticalAlign: "center",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeRichBlock(
              `edit_lb50_${seedId}`,
              "Silhouette & Matières",
              "Des coupes pensées pour chaque instant",
              "<p>Une ligne sobre et durable, présentée dans les proportions de votre direction artistique avec livraison partout en Algérie.</p>",
              "Découvrir la capsule"
            )],
            columnTwo: [makeDomainBlock(
              "EditorialMosaicBlock",
              `mos_lb50_${seedId}`,
              "editorial_mosaic",
              "Mosaïque Lookbook",
              { kicker: "Sélection éditoriale", title: "Univers & matières", layout: "hero-left", textPlacement: "overlay" },
              0,
              sector
            )],
            columnThree: [],
          },
        }],
      },
    }),
  },
  {
    id: "offre-phare-cod-69",
    label: "Offre Phare & Paiement à la livraison",
    sector: "Conversion DZ",
    layoutHint: "2-1",
    description: "Sélection vedette couplée au paiement à la livraison 69 wilayas",
    buildBlock: (seedId, sector = "mode") => ({
      type: "SectionContainer",
      props: {
        id: `preset_cod69_${seedId}`,
        label: "Offre Phare & Paiement à la livraison",
        maxWidth: "wide",
        paddingY: "lg",
        paddingX: "md",
        backgroundColor: "var(--store-scheme-sand-bg, var(--store-canvas, #F5F2ED))",
        borderRadius: "md",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_cod69_${seedId}`,
            columns: "2-1",
            gap: "md",
            verticalAlign: "stretch",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeDomainBlock(
              "BestSellersBlock",
              `best_cod69_${seedId}`,
              "best_sellers",
              "Nos meilleures ventes",
              { title: "Nos meilleures ventes", maxItems: 4, columnsDesktop: 2 },
              0,
              sector
            )],
            columnTwo: [makeDomainBlock(
              "DeliveryInfoBlock",
              `deliv_cod69_${seedId}`,
              "delivery_info",
              "Paiement à la livraison 69 Wilayas",
              { title: "Paiement à la livraison 69 Wilayas", defaultTimeframe: "24h à 72h selon la wilaya" },
              0,
              sector
            )],
            columnThree: [],
          },
        }],
      },
    }),
  },
  {
    id: "categories-coup-de-coeur",
    label: "Sélection Catégories + Coup de Cœur",
    sector: "Catalogue",
    layoutHint: "1-2",
    description: "Navigation par rayons en colonne principale et sélection vedette à côté",
    buildBlock: (seedId, sector = "mode") => ({
      type: "SectionContainer",
      props: {
        id: `preset_catcc_${seedId}`,
        label: "Catégories & Coup de Cœur",
        maxWidth: "contained",
        paddingY: "md",
        paddingX: "md",
        backgroundColor: "var(--store-scheme-light-bg, var(--store-canvas, #FAF9F6))",
        borderRadius: "lg",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_catcc_${seedId}`,
            columns: "1-2",
            gap: "lg",
            verticalAlign: "start",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeDomainBlock(
              "FeaturedCategoriesBlock",
              `cat_cc_${seedId}`,
              "featured_categories",
              "Explorer par rayon",
              { title: "Explorer par rayon" },
              0,
              sector
            )],
            columnTwo: [makeDomainBlock(
              "NewArrivalsBlock",
              `new_cc_${seedId}`,
              "new_arrivals",
              "Nouveautés Coup de Cœur",
              { title: "Nouveautés Coup de Cœur", maxItems: 4, columnsDesktop: 2 },
              0,
              sector
            )],
            columnThree: [],
          },
        }],
      },
    }),
  },
  {
    id: "manifeste-marque-faq",
    label: "Manifeste Marque & Questions fréquentes",
    sector: "Réassurance",
    layoutHint: "2",
    description: "Identité de marque et réponses aux questions fréquentes avant commande",
    buildBlock: (seedId, sector = "mode") => ({
      type: "SectionContainer",
      props: {
        id: `preset_faq_${seedId}`,
        label: "Manifeste & FAQ",
        maxWidth: "contained",
        paddingY: "lg",
        paddingX: "md",
        backgroundColor: "var(--store-scheme-sand-bg, var(--store-surface, #F4F2EE))",
        borderRadius: "md",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_faq_${seedId}`,
            columns: "2",
            gap: "lg",
            verticalAlign: "start",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeRichBlock(
              `edit_faq_${seedId}`,
              "Notre engagement",
              "Transparence, délai clair et suivi humain",
              "<p>Retrouvez nos réponses sur les délais par wilaya, les échanges de taille et le paiement à la livraison.</p>",
              "Voir le catalogue"
            )],
            columnTwo: [makeDomainBlock(
              "FaqAccordionBlock",
              `faq_m_${seedId}`,
              "faq_accordion",
              "Questions fréquentes",
              { title: "Questions fréquentes" },
              0,
              sector
            )],
            columnThree: [],
          },
        }],
      },
    }),
  },
];
