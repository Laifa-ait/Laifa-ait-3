import type { ComponentData } from "@puckeditor/core";
import type { StoreThemeSector } from "../../../../../domains/seller/customPage.types";
import { makeDomainBlock, makeRichBlock } from "./puckPresetBuilders";
import { OLMART_PUCK_PRESETS_EXTRA } from "./puckPresetsExtra";

export interface OlmartMultiColumnPreset {
  id: string;
  label: string;
  sector: string;
  description: string;
  layoutHint?: "2" | "3" | "2-1" | "1-2";
  buildBlock: (seedId: string, sector?: StoreThemeSector) => ComponentData;
}

export const OLMART_PUCK_PRESETS_31: readonly OlmartMultiColumnPreset[] = [
  {
    id: "parapharmacie-soins",
    label: "Parapharmacie & Conseils",
    sector: "Beauté / Santé",
    layoutHint: "2-1",
    description: "2 colonnes : texte expert + engagements livraison 69 wilayas",
    buildBlock: (seedId, sector = "beaute") => ({
      type: "SectionContainer",
      props: {
        id: `preset_para_${seedId}`,
        label: "Parapharmacie & Conseils",
        maxWidth: "contained",
        paddingY: "md",
        paddingX: "md",
        backgroundColor: "var(--store-canvas, #F8FAFC)",
        borderRadius: "lg",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_para_${seedId}`,
            columns: "2-1",
            gap: "md",
            verticalAlign: "center",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeRichBlock(
              `edit_para_${seedId}`,
              "Dermo-Cosmétique & Authenticité",
              "Soins sélectionnés par nos pharmaciens",
              "<p>Chaque référence est <strong>100% authentique</strong> et expédiée rapidement vers les 69 wilayas.</p><ul><li>Conseil personnalisé avant commande</li><li>Paiement à la livraison</li></ul>",
              "Explorer la sélection"
            )],
            columnTwo: [makeDomainBlock(
              "DeliveryInfoBlock",
              `deliv_para_${seedId}`,
              "delivery_info",
              "Livraison 69 Wilayas",
              { title: "Livraison 69 Wilayas", defaultTimeframe: "24h à 48h selon la wilaya" },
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
    id: "mode-lookbook",
    label: "Mode & Lookbook",
    sector: "Prêt-à-porter",
    layoutHint: "1-2",
    description: "Éditorial collection + grille produits live côte à côte",
    buildBlock: (seedId, sector = "mode") => ({
      type: "SectionContainer",
      props: {
        id: `preset_mode_${seedId}`,
        label: "Mode & Lookbook",
        maxWidth: "contained",
        paddingY: "lg",
        paddingX: "md",
        backgroundColor: "var(--store-surface, #FFFFFF)",
        borderRadius: "none",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_mode_${seedId}`,
            columns: "1-2",
            gap: "lg",
            verticalAlign: "start",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeRichBlock(
              `edit_mode_${seedId}`,
              "Capsule de Saison",
              "Coupes contemporaines & matières durables",
              "<p>Découvrez les pièces phares de la saison, disponibles avec <em>échange taille facile</em> partout en Algérie.</p>",
              "Voir le catalogue"
            )],
            columnTwo: [makeDomainBlock(
              "FeaturedProductsBlock",
              `feat_mode_${seedId}`,
              "featured_products",
              "Pièces de la Capsule",
              { title: "Pièces de la Capsule", maxItems: 4, columnsDesktop: 2 },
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
    id: "hightech-confiance",
    label: "High-Tech & Garantie",
    sector: "Électronique",
    layoutHint: "3",
    description: "3 colonnes : offre phare, livraison express et retours garantis",
    buildBlock: (seedId, sector = "tech") => ({
      type: "SectionContainer",
      props: {
        id: `preset_tech_${seedId}`,
        label: "High-Tech & Garantie",
        maxWidth: "wide",
        paddingY: "md",
        paddingX: "md",
        backgroundColor: "var(--store-canvas, #F1F5F9)",
        borderRadius: "md",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_tech_${seedId}`,
            columns: "3",
            gap: "md",
            verticalAlign: "stretch",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeRichBlock(
              `edit_tech_${seedId}`,
              "Offre Vérifiée",
              "Garantie constructeur incluse",
              "<p>Appareils testés avant expédition avec <strong>vérification à la réception</strong>.</p>",
              "Voir les offres"
            )],
            columnTwo: [makeDomainBlock(
              "DeliveryInfoBlock",
              `deliv_tech_${seedId}`,
              "delivery_info",
              "Livraison Assurée",
              { title: "Livraison Assurée" },
              0,
              sector
            )],
            columnThree: [makeDomainBlock(
              "ReturnPolicyBlock",
              `ret_tech_${seedId}`,
              "return_policy",
              "SAV & Échanges",
              {
                title: "SAV & Échanges",
                delayDays: 14,
                conditions: "Échange ou remboursement sous 14 jours sur présentation du reçu.",
                returnShippingFeeBy: "seller",
              },
              1,
              sector
            )],
          },
        }],
      },
    }),
  },
  {
    id: "maison-artisanat",
    label: "Maison & Artisanat",
    sector: "Décoration DZ",
    layoutHint: "2",
    description: "Manifeste atelier + avis clients vérifiés en 2 colonnes",
    buildBlock: (seedId, sector = "artisanat") => ({
      type: "SectionContainer",
      props: {
        id: `preset_maison_${seedId}`,
        label: "Maison & Artisanat",
        maxWidth: "contained",
        paddingY: "lg",
        paddingX: "md",
        backgroundColor: "var(--store-scheme-sand-bg, var(--store-surface, #FAF8F5))",
        borderRadius: "lg",
        visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_maison_${seedId}`,
            columns: "2",
            gap: "lg",
            verticalAlign: "center",
            stackOnMobile: true,
            visibility: {},
            columnOne: [makeRichBlock(
              `edit_maison_${seedId}`,
              "Savoir-Faire Algérien",
              "Pièces façonnées pour durer",
              "<blockquote>Chaque objet porte la signature de nos artisans locaux et un emballage renforcé.</blockquote>",
              "Découvrir l'atelier"
            )],
            columnTwo: [makeDomainBlock(
              "VerifiedReviewsBlock",
              `rev_maison_${seedId}`,
              "verified_reviews",
              "Avis de nos clients",
              {},
              0,
              sector
            )],
            columnThree: [],
          },
        }],
      },
    }),
  },
  ...OLMART_PUCK_PRESETS_EXTRA,
];
