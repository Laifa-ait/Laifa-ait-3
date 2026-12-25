import type { ComponentData } from "@puckeditor/core";
import { OLMART_PUCK_SCHEMA_VERSION } from "../puck.types";
import { OLMART_PUCK_PRESETS_EXTRA } from "./puckPresetsExtra";

export interface OlmartMultiColumnPreset {
  id: string;
  label: string;
  sector: string;
  description: string;
  buildBlock: (seedId: string) => ComponentData;
}

function makeRichBlock(id: string, kicker: string, heading: string, body: string, ctaLabel: string): ComponentData {
  return {
    type: "RichEditorialText",
    props: {
      id, kicker, heading, body, ctaLabel, ctaUrl: "#catalogue",
      featuredProductIds: [], visibility: { textAlign: "left" },
    },
  };
}

function makeDomainBlock(
  type: string, id: string, sectionType: string, title: string, settings: Record<string, unknown> = {}, order = 0
): ComponentData {
  return {
    type,
    props: { id, sectionType, title, isVisible: true, isLocked: false, order, settings, schemaVersion: OLMART_PUCK_SCHEMA_VERSION },
  };
}

export const OLMART_PUCK_PRESETS_31: readonly OlmartMultiColumnPreset[] = [
  {
    id: "parapharmacie-soins",
    label: "Parapharmacie & Conseils",
    sector: "Beauté / Santé",
    description: "2 colonnes : texte expert + engagements livraison 69 wilayas",
    buildBlock: (seedId) => ({
      type: "SectionContainer",
      props: {
        id: `preset_para_${seedId}`, label: "Preset Parapharmacie 3.1",
        maxWidth: "contained", paddingY: "md", paddingX: "md", backgroundColor: "var(--store-canvas, #F8FAFC)", borderRadius: "lg", visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_para_${seedId}`, columns: "2-1", gap: "md", verticalAlign: "center", stackOnMobile: true, visibility: {},
            columnOne: [makeRichBlock(
              `edit_para_${seedId}`, "Dermo-Cosmétique & Authenticité", "Soins sélectionnés par nos pharmaciens",
              "<p>Chaque référence est <strong>100% authentique</strong> et expédiée rapidement vers les 69 wilayas.</p><ul><li>Conseil personnalisé avant commande</li><li>Paiement à la livraison (COD)</li></ul>",
              "Explorer la sélection"
            )],
            columnTwo: [makeDomainBlock("DeliveryInfoBlock", `deliv_para_${seedId}`, "delivery_info", "Livraison 69 Wilayas", { headline: "Expédition rapide 24h-48h", codAvailable: true })],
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
    description: "Éditorial collection + grille produits live côte à côte",
    buildBlock: (seedId) => ({
      type: "SectionContainer",
      props: {
        id: `preset_mode_${seedId}`, label: "Preset Lookbook Mode 3.1",
        maxWidth: "contained", paddingY: "lg", paddingX: "md", backgroundColor: "var(--store-surface, #FFFFFF)", borderRadius: "none", visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_mode_${seedId}`, columns: "1-2", gap: "lg", verticalAlign: "start", stackOnMobile: true, visibility: {},
            columnOne: [makeRichBlock(
              `edit_mode_${seedId}`, "Capsule de Saison", "Coupes contemporaines & matières durables",
              "<p>Découvrez les pièces phares de la saison, disponibles avec <em>échange taille facile</em> partout en Algérie.</p>",
              "Voir le catalogue"
            )],
            columnTwo: [makeDomainBlock("FeaturedProductsBlock", `feat_mode_${seedId}`, "featured_products", "Pièces de la Capsule", { maxItems: 4, columnsDesktop: 2 })],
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
    description: "3 colonnes : offre phare, livraison express et retours garantis",
    buildBlock: (seedId) => ({
      type: "SectionContainer",
      props: {
        id: `preset_tech_${seedId}`, label: "Preset High-Tech 3.1",
        maxWidth: "wide", paddingY: "md", paddingX: "md", backgroundColor: "var(--store-canvas, #F1F5F9)", borderRadius: "md", visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_tech_${seedId}`, columns: "3", gap: "md", verticalAlign: "stretch", stackOnMobile: true, visibility: {},
            columnOne: [makeRichBlock(
              `edit_tech_${seedId}`, "Offre Vérifiée", "Garantie constructeur incluse",
              "<p>Appareils testés avant expédition avec <strong>vérification à la réception</strong>.</p>",
              "Voir les offres"
            )],
            columnTwo: [makeDomainBlock("DeliveryInfoBlock", `deliv_tech_${seedId}`, "delivery_info", "Livraison Assurée")],
            columnThree: [makeDomainBlock("ReturnPolicyBlock", `ret_tech_${seedId}`, "return_policy", "SAV & Échanges", {}, 1)],
          },
        }],
      },
    }),
  },
  {
    id: "maison-artisanat",
    label: "Maison & Artisanat",
    sector: "Décoration DZ",
    description: "Manifeste atelier + avis clients vérifiés en 2 colonnes",
    buildBlock: (seedId) => ({
      type: "SectionContainer",
      props: {
        id: `preset_maison_${seedId}`, label: "Preset Maison & Artisanat 3.1",
        maxWidth: "contained", paddingY: "lg", paddingX: "md", backgroundColor: "var(--store-scheme-sand-bg, var(--store-surface, #FAF8F5))", borderRadius: "lg", visibility: {},
        children: [{
          type: "ColumnsGrid",
          props: {
            id: `cols_maison_${seedId}`, columns: "2", gap: "lg", verticalAlign: "center", stackOnMobile: true, visibility: {},
            columnOne: [makeRichBlock(
              `edit_maison_${seedId}`, "Savoir-Faire Algérien", "Pièces façonnées pour durer",
              "<blockquote>Chaque objet porte la signature de nos artisans locaux et un emballage renforcé.</blockquote>",
              "Découvrir l'atelier"
            )],
            columnTwo: [makeDomainBlock("VerifiedReviewsBlock", `rev_maison_${seedId}`, "verified_reviews", "Avis de nos clients")],
            columnThree: [],
          },
        }],
      },
    }),
  },
  ...OLMART_PUCK_PRESETS_EXTRA,
];
