import React from "react";
import { createUsePuck } from "@puckeditor/core";
import type { Config, Viewports } from "@puckeditor/core";
import {
  ColumnsGridConfig,
  SectionContainerConfig,
} from "./catalog/layoutContainerComponents";
import {
  RichEditorialTextConfig,
  SpacerBlockConfig,
} from "./catalog/editorialComponents";
import { FrameConfig } from "./catalog/atelierFrameContainer";
import { GridConfig } from "./catalog/atelierGridContainer";
import {
  ArtboardOverlayConfig,
  OverlayItemConfig,
} from "./catalog/atelierOverlayContainers";
import { OLMART_ATOMIC_COMPONENT_TYPES } from "./catalog/atomicComponentTypes";
import { OLMART_ATOMIC_COMPONENTS } from "./catalog/atomicCatalogRegistry";
import { buildDomainSectionPuckComponents } from "./catalog/domainSectionFactory";
import { usePuckStoreRuntime } from "./puck.runtimeContext";
import {
  buildStoreThemeCssVariables,
  resolveThemeDataAttributes,
} from "../../../../components/Store/storeThemeVars";
import type {
  OlmartPuckComponentPropsMap,
  OlmartPuckRootProps,
} from "./puck.types";
import { OLMART_PUCK_SCHEMA_VERSION } from "./puck.types";

const domainComponents = buildDomainSectionPuckComponents();

const PuckRootContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, sectionGapPx = 0, previewDir = "ltr", isDarkMode = false } = usePuckStoreRuntime();
  const themeVars = buildStoreThemeCssVariables(theme, isDarkMode, previewDir);
  const themeDataAttrs = resolveThemeDataAttributes(theme, isDarkMode);
  const containerStyle: React.CSSProperties = {
    ...themeVars,
    ...(sectionGapPx > 0
      ? ({ gap: `${sectionGapPx}px`, "--store-root-section-gap": `${sectionGapPx}px` } as React.CSSProperties)
      : {}),
  };
  return (
    <div
      data-testid="puck-root-sections-container"
      dir={previewDir}
      {...themeDataAttrs}
      className="flex flex-col w-full"
      style={containerStyle}
    >
      {children}
    </div>
  );
};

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
    render: ({ children }) => <PuckRootContainer>{children}</PuckRootContainer>,
  },
  categories: {
    structure: {
      title: "Structure & Mise en page",
      defaultExpanded: true,
      components: [
        "Frame",
        "Grid",
        "ArtboardOverlay",
        "OverlayItem",
        "SectionContainer",
        "ColumnsGrid",
        "RichEditorialText",
        "SpacerBlock",
      ],
    },
    atoms: {
      title: "Éléments simples",
      defaultExpanded: false,
      components: [...OLMART_ATOMIC_COMPONENT_TYPES],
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
        "LookbookHotspotsBlock",
        "EditorialMosaicBlock",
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
    Frame: FrameConfig,
    Grid: GridConfig,
    ArtboardOverlay: ArtboardOverlayConfig,
    OverlayItem: OverlayItemConfig,
    SectionContainer: SectionContainerConfig,
    ColumnsGrid: ColumnsGridConfig,
    SpacerBlock: SpacerBlockConfig,
    RichEditorialText: RichEditorialTextConfig,
    ...OLMART_ATOMIC_COMPONENTS,
    ...domainComponents,
  },
};

export const useOlmartPuck = createUsePuck<OlmartPuckConfig>();

export {
  OLMART_PUCK_DICTIONARY_FR as OLMART_PUCK_DICTIONARY,
  OLMART_PUCK_DICTIONARY_AR,
  resolveOlmartPuckDictionary,
} from "./puckDictionaries";

export const OLMART_PUCK_VIEWPORTS: Viewports = [
  { width: 390, height: 844, label: "Mobile (390×844)", icon: "Smartphone" },
  { width: 768, height: "auto", label: "Tablette (768px)", icon: "Tablet" },
  { width: 1280, height: "auto", label: "Bureau (1280px)", icon: "Monitor" },
];
