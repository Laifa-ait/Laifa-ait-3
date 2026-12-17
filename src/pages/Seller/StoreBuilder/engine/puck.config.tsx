import { createUsePuck } from "@puckeditor/core";
import type { Config, Dictionary, Viewports } from "@puckeditor/core";
import {
  ColumnsGridConfig,
  SectionContainerConfig,
} from "./catalog/layoutContainerComponents";
import {
  RichEditorialTextConfig,
  SpacerBlockConfig,
} from "./catalog/editorialComponents";
import { buildDomainSectionPuckComponents } from "./catalog/domainSectionFactory";
import type {
  OlmartPuckComponentPropsMap,
  OlmartPuckRootProps,
} from "./puck.types";
import { OLMART_PUCK_SCHEMA_VERSION } from "./puck.types";

const domainComponents = buildDomainSectionPuckComponents();

export type OlmartPuckConfig = Config<
  OlmartPuckComponentPropsMap,
  OlmartPuckRootProps
>;

export const olmartPuckConfig: OlmartPuckConfig = {
  root: {
    defaultProps: {
      title: "Boutique Olmart",
      schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
    },
    fields: {
      title: { type: "text", label: "Titre de la page" },
      pageSlug: { type: "text", label: "Slug de page (optionnel)" },
    },
    render: ({ children }) => <div className="flex flex-col w-full">{children}</div>,
  },
  categories: {
    structure: {
      title: "Structure & Mise en page",
      defaultExpanded: true,
      components: [
        "SectionContainer",
        "ColumnsGrid",
        "RichEditorialText",
        "SpacerBlock",
      ],
    },
    commerce: {
      title: "Commerce & Produits",
      defaultExpanded: true,
      components: [
        "FeaturedProductsBlock",
        "ProductGridBlock",
        "NewArrivalsBlock",
        "BestSellersBlock",
        "FeaturedCategoriesBlock",
        "CuratedCollectionsBlock",
      ],
    },
    content: {
      title: "Contenu & Présentation",
      defaultExpanded: false,
      components: [
        "HeroBannerBlock",
        "PromoCarouselBlock",
        "KineticMarqueeBlock",
        "BrandStoryBlock",
        "ShowcaseVideoBlock",
      ],
    },
    trust: {
      title: "Olmart Algérie & Confiance",
      defaultExpanded: false,
      components: [
        "DeliveryInfoBlock",
        "VerifiedReviewsBlock",
        "ReturnPolicyBlock",
        "FaqAccordionBlock",
        "ContactFooterBlock",
      ],
    },
  },
  components: {
    SectionContainer: SectionContainerConfig,
    ColumnsGrid: ColumnsGridConfig,
    SpacerBlock: SpacerBlockConfig,
    RichEditorialText: RichEditorialTextConfig,
    ...domainComponents,
  },
};

export const useOlmartPuck = createUsePuck<OlmartPuckConfig>();

export const OLMART_PUCK_VIEWPORTS: Viewports = [
  { width: 390, height: "auto", label: "Mobile (390px)", icon: "Smartphone" },
  { width: 768, height: "auto", label: "Tablette (768px)", icon: "Tablet" },
  { width: 1220, height: "auto", label: "Desktop (1220px)", icon: "Monitor" },
];

export const OLMART_PUCK_DICTIONARY: Partial<Dictionary> = {
  searchComponents: "Rechercher un bloc...",
  noComponentsFound: "Aucun bloc trouvé",
  add: "Ajouter",
  delete: "Supprimer",
  duplicate: "Dupliquer",
};
