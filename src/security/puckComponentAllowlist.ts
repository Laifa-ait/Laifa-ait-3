/**
 * Browser-safe single source of truth for allowed Puck component types
 * and structural nesting budgets shared between client and server validators.
 */
export const PUCK_MAX_NESTING_DEPTH = 8;

export const SERVER_ALLOWED_PUCK_COMPONENT_TYPES: ReadonlySet<string> = new Set([
  "SectionContainer",
  "ColumnsGrid",
  "Frame",
  "Grid",
  "ArtboardOverlay",
  "OverlayItem",
  "SpacerBlock",
  "RichEditorialText",
  "HeroBannerBlock",
  "PromoCarouselBlock",
  "KineticMarqueeBlock",
  "FeaturedCategoriesBlock",
  "CuratedCollectionsBlock",
  "NewArrivalsBlock",
  "FeaturedProductsBlock",
  "BestSellersBlock",
  "ProductGridBlock",
  "BrandStoryBlock",
  "ShowcaseVideoBlock",
  "LookbookHotspotsBlock",
  "EditorialMosaicBlock",
  "VerifiedReviewsBlock",
  "DeliveryInfoBlock",
  "ReturnPolicyBlock",
  "FaqAccordionBlock",
  "ContactFooterBlock",
]);
