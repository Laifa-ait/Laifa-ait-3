import type { ComponentData, Data, RichText, Slot } from "@puckeditor/core";
import type {
  CustomPageSection,
  CustomPageSectionStyles,
  CustomPageSectionType,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import type { NodeResponsiveStyleMap } from "../../../../types/studioStyleAst";
import type {
  OlmartAtomicComponentPropsMap,
  OlmartAtomicComponentType,
} from "./puckAtomic.types";
import type { AtelierBoxProps } from "./adapters/atelierBoxStyleHelper";

export type { AtelierBoxProps };

export const OLMART_PUCK_SCHEMA_VERSION = 3 as const;
export const OLMART_STUDIO_VERSION = "3.1.0.0" as const;

export type OlmartStructuralComponentType =
  | "SectionContainer"
  | "ColumnsGrid"
  | "Frame"
  | "Grid"
  | "ArtboardOverlay"
  | "OverlayItem"
  | "SpacerBlock"
  | "RichEditorialText"
  | OlmartAtomicComponentType;

export type OlmartDomainComponentType =
  | "HeroBannerBlock"
  | "PromoCarouselBlock"
  | "KineticMarqueeBlock"
  | "FeaturedCategoriesBlock"
  | "CuratedCollectionsBlock"
  | "NewArrivalsBlock"
  | "FeaturedProductsBlock"
  | "BestSellersBlock"
  | "ProductGridBlock"
  | "BrandStoryBlock"
  | "ShowcaseVideoBlock"
  | "LookbookHotspotsBlock"
  | "EditorialMosaicBlock"
  | "VerifiedReviewsBlock"
  | "DeliveryInfoBlock"
  | "ReturnPolicyBlock"
  | "FaqAccordionBlock"
  | "ContactFooterBlock";

export type OlmartPuckComponentType =
  | OlmartStructuralComponentType
  | OlmartDomainComponentType;

export interface ResponsiveVisibilityValue {
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
  textAlign?: "left" | "center" | "right";
}

export interface DomainSectionPuckProps {
  sectionType?: CustomPageSectionType;
  title?: string;
  subtitle?: string;
  isVisible?: boolean;
  isLocked?: boolean;
  order?: number;
  settings?: Record<string, unknown>;
  styles?: CustomPageSectionStyles;
  schemaVersion?: number;
}

export interface SectionContainerProps {
  label?: string;
  maxWidth: "full" | "wide" | "contained" | "narrow";
  paddingY: "none" | "sm" | "md" | "lg" | "xl";
  paddingX: "none" | "sm" | "md" | "lg";
  backgroundColor?: string;
  backgroundImageUrl?: string;
  borderRadius: "none" | "sm" | "md" | "lg" | "xl";
  visibility?: ResponsiveVisibilityValue;
  children: Slot;
}

export interface ColumnsGridProps {
  columns: "2" | "3" | "2-1" | "1-2";
  gap: "sm" | "md" | "lg";
  verticalAlign: "start" | "center" | "stretch";
  stackOnMobile: boolean;
  visibility?: ResponsiveVisibilityValue;
  columnOne: Slot;
  columnTwo: Slot;
  columnThree?: Slot;
}

export interface FrameProps extends AtelierBoxProps {
  label?: string;
  direction: "row" | "column";
  wrap: "nowrap" | "wrap";
  gapPx: number;
  justify: "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly";
  align: "stretch" | "flex-start" | "center" | "flex-end" | "baseline";
  paddingX: number;
  paddingY: number;
  minHeightPx: number;
  maxWidth: "full" | "wide" | "contained" | "narrow";
  overflow: "visible" | "clip" | "auto";
  sticky: boolean;
  backgroundColor?: string;
  borderRadiusPx: number;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
  children: Slot;
}

export interface GridProps extends AtelierBoxProps {
  label?: string;
  colsDesktop: number;
  colsTablet: number;
  colsMobile: number;
  gapX: number;
  gapY: number;
  alignItems: "stretch" | "start" | "center" | "end";
  justifyItems: "stretch" | "start" | "center" | "end";
  subgrid: boolean;
  maxWidth?: "full" | "wide" | "contained" | "narrow";
  paddingX: number;
  paddingY: number;
  backgroundColor?: string;
  borderRadiusPx: number;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
  children: Slot;
}

export interface ArtboardOverlayProps extends AtelierBoxProps {
  label?: string;
  heightPx: number;
  backgroundColor?: string;
  backgroundImageUrl?: string;
  borderRadiusPx: number;
  overflow: "clip" | "visible";
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
  children: Slot;
}

export interface OverlayItemProps extends AtelierBoxProps {
  label?: string;
  insetInlineStartPct: number;
  topPct: number;
  widthPct: number;
  zIndex: number;
  rotateDeg: number;
  opacity: number;
  backgroundColor?: string;
  paddingPx?: number;
  borderRadiusPx?: number;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
  children: Slot;
}

export interface SpacerBlockProps {
  heightPx: number;
  showDivider: boolean;
  dividerColor?: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface RichEditorialTextProps {
  kicker?: string;
  heading: string;
  body: RichText;
  ctaLabel?: string;
  ctaUrl?: string;
  accentColor?: string;
  featuredProductIds?: string[];
  mediaUrl?: string;
  mediaFocalPosition?: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface OlmartPuckRootProps {
  title?: string;
  schemaVersion?: number;
  studioVersion?: string;
  pageSlug?: string;
}

export type OlmartPuckComponentPropsMap = OlmartAtomicComponentPropsMap & {
  SectionContainer: SectionContainerProps;
  ColumnsGrid: ColumnsGridProps;
  Frame: FrameProps;
  Grid: GridProps;
  ArtboardOverlay: ArtboardOverlayProps;
  OverlayItem: OverlayItemProps;
  SpacerBlock: SpacerBlockProps;
  RichEditorialText: RichEditorialTextProps;
  HeroBannerBlock: DomainSectionPuckProps;
  PromoCarouselBlock: DomainSectionPuckProps;
  KineticMarqueeBlock: DomainSectionPuckProps;
  FeaturedCategoriesBlock: DomainSectionPuckProps;
  CuratedCollectionsBlock: DomainSectionPuckProps;
  NewArrivalsBlock: DomainSectionPuckProps;
  FeaturedProductsBlock: DomainSectionPuckProps;
  BestSellersBlock: DomainSectionPuckProps;
  ProductGridBlock: DomainSectionPuckProps;
  BrandStoryBlock: DomainSectionPuckProps;
  ShowcaseVideoBlock: DomainSectionPuckProps;
  LookbookHotspotsBlock: DomainSectionPuckProps;
  EditorialMosaicBlock: DomainSectionPuckProps;
  VerifiedReviewsBlock: DomainSectionPuckProps;
  DeliveryInfoBlock: DomainSectionPuckProps;
  ReturnPolicyBlock: DomainSectionPuckProps;
  FaqAccordionBlock: DomainSectionPuckProps;
  ContactFooterBlock: DomainSectionPuckProps;
};

export type OlmartPuckComponentData = ComponentData<Record<string, unknown>, string>;

export type OlmartPuckData = Data<OlmartPuckComponentPropsMap, OlmartPuckRootProps>;

export interface PuckStoreRuntimeContextValue {
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  isEditable: boolean;
  previewViewport?: "mobile" | "tablet" | "desktop";
  previewDir?: "ltr" | "rtl";
  isDarkMode?: boolean;
  selectedSectionId: string | null;
  onSelectSection?: (sectionId: string) => void;
  totalTopLevelSections: number;
  sectionOrderIndexMap: ReadonlyMap<string, number>;
  sectionGapPx?: number;
}

export interface PuckMigrationResult {
  puckData: OlmartPuckData;
  migratedFromLegacy: boolean;
  sourceSectionsCount: number;
}

export interface DomainSectionResolutionInput { sections: CustomPageSection[]; puckData?: Record<string, unknown> | null; shopName?: string; }
