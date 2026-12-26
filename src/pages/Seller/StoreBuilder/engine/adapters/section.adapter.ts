import type { CustomPageSectionType } from "../../../../../domains/seller/customPage.types";
import type {
  OlmartDomainComponentType,
  OlmartPuckComponentType,
  OlmartStructuralComponentType,
} from "../puck.types";
import { EDITORIAL_PUCK_DOMAIN_REGISTRY } from "../editorialPuckMeta";
import { OLMART_ATOMIC_COMPONENT_TYPES } from "../catalog/atomicCatalogRegistry";

export const OLMART_SECTION_TO_PUCK_TYPE: Record<
  CustomPageSectionType,
  OlmartDomainComponentType
> = {
  hero_banner: "HeroBannerBlock",
  promo_carousel: "PromoCarouselBlock",
  kinetic_marquee: "KineticMarqueeBlock",
  featured_categories: "FeaturedCategoriesBlock",
  curated_collections: "CuratedCollectionsBlock",
  new_arrivals: "NewArrivalsBlock",
  featured_products: "FeaturedProductsBlock",
  best_sellers: "BestSellersBlock",
  product_grid: "ProductGridBlock",
  brand_story: "BrandStoryBlock",
  showcase_video: "ShowcaseVideoBlock",
  lookbook_hotspots: "LookbookHotspotsBlock",
  editorial_mosaic: "EditorialMosaicBlock",
  verified_reviews: "VerifiedReviewsBlock",
  delivery_info: "DeliveryInfoBlock",
  return_policy: "ReturnPolicyBlock",
  faq_accordion: "FaqAccordionBlock",
  contact_footer: "ContactFooterBlock",
};

export const PUCK_TYPE_TO_OLMART_SECTION: Record<
  OlmartDomainComponentType,
  CustomPageSectionType
> = {
  HeroBannerBlock: "hero_banner",
  PromoCarouselBlock: "promo_carousel",
  KineticMarqueeBlock: "kinetic_marquee",
  FeaturedCategoriesBlock: "featured_categories",
  CuratedCollectionsBlock: "curated_collections",
  NewArrivalsBlock: "new_arrivals",
  FeaturedProductsBlock: "featured_products",
  BestSellersBlock: "best_sellers",
  ProductGridBlock: "product_grid",
  BrandStoryBlock: "brand_story",
  ShowcaseVideoBlock: "showcase_video",
  LookbookHotspotsBlock: "lookbook_hotspots",
  EditorialMosaicBlock: "editorial_mosaic",
  VerifiedReviewsBlock: "verified_reviews",
  DeliveryInfoBlock: "delivery_info",
  ReturnPolicyBlock: "return_policy",
  FaqAccordionBlock: "faq_accordion",
  ContactFooterBlock: "contact_footer",
};

export const OLMART_STRUCTURAL_COMPONENT_TYPES: readonly OlmartStructuralComponentType[] = [
  "SectionContainer", "ColumnsGrid", "Frame", "Grid",
  "ArtboardOverlay", "OverlayItem", "SpacerBlock", "RichEditorialText",
  ...OLMART_ATOMIC_COMPONENT_TYPES,
];

export const OLMART_DOMAIN_COMPONENT_TYPES: readonly OlmartDomainComponentType[] =
  Object.values(OLMART_SECTION_TO_PUCK_TYPE);

export const OLMART_ALLOWED_PUCK_COMPONENTS: ReadonlySet<string> = new Set<string>([
  ...OLMART_STRUCTURAL_COMPONENT_TYPES,
  ...OLMART_DOMAIN_COMPONENT_TYPES,
]);

export interface DomainComponentMetadata {
  puckType: OlmartDomainComponentType;
  sectionType: CustomPageSectionType;
  label: string;
  defaultTitle: string;
  category: "commerce" | "content" | "trust";
  defaultSettings: Record<string, unknown>;
}

export const OLMART_DOMAIN_COMPONENT_REGISTRY: readonly DomainComponentMetadata[] = [
  {
    puckType: "HeroBannerBlock",
    sectionType: "hero_banner",
    label: "Bannière Principale",
    defaultTitle: "Bannière d'accueil",
    category: "content",
    defaultSettings: {
      title: "Collection Nouvelle Saison",
      subtitle: "Des pièces sélectionnées avec soin, livrées dans les 69 wilayas.",
      ctaText: "Découvrir la boutique",
      ctaLink: "#catalogue",
      heroLayout: "editorial-split",
    },
  },
  {
    puckType: "PromoCarouselBlock",
    sectionType: "promo_carousel",
    label: "Carrousel Promo",
    defaultTitle: "Carrousel Promotionnel",
    category: "content",
    defaultSettings: { slides: [], autoplay: true, intervalSec: 5 },
  },
  {
    puckType: "KineticMarqueeBlock",
    sectionType: "kinetic_marquee",
    label: "Bandeau Cinétique",
    defaultTitle: "Bandeau Annonce",
    category: "content",
    defaultSettings: {
      textFr: "LIVRAISON 69 WILAYAS • PAIEMENT À LA LIVRAISON • QUALITÉ GARANTIE",
      speed: "normal",
    },
  },
  {
    puckType: "FeaturedCategoriesBlock",
    sectionType: "featured_categories",
    label: "Rayons & Catégories",
    defaultTitle: "Nos Rayons",
    category: "commerce",
    defaultSettings: { title: "Nos Rayons", categories: [], layout: "grid" },
  },
  {
    puckType: "CuratedCollectionsBlock",
    sectionType: "curated_collections",
    label: "Collections Ciblées",
    defaultTitle: "Collections",
    category: "commerce",
    defaultSettings: { title: "Collections sélectionnées", collections: [] },
  },
  {
    puckType: "FeaturedProductsBlock",
    sectionType: "featured_products",
    label: "Produits Vedettes",
    defaultTitle: "Sélection Vedette",
    category: "commerce",
    defaultSettings: { title: "Produits Vedettes", productIds: [], layout: "grid", maxItems: 8 },
  },
  {
    puckType: "NewArrivalsBlock",
    sectionType: "new_arrivals",
    label: "Nouveautés",
    defaultTitle: "Nouveautés",
    category: "commerce",
    defaultSettings: { title: "Nouveautés", maxItems: 8, layout: "grid" },
  },
  {
    puckType: "BestSellersBlock",
    sectionType: "best_sellers",
    label: "Meilleures Ventes",
    defaultTitle: "Meilleures Ventes",
    category: "commerce",
    defaultSettings: { title: "Meilleures Ventes", maxItems: 8, layout: "grid" },
  },
  {
    puckType: "ProductGridBlock",
    sectionType: "product_grid",
    label: "Catalogue Produits",
    defaultTitle: "Catalogue Complet",
    category: "commerce",
    defaultSettings: { title: "Tout le Catalogue", maxItems: 12, layout: "grid" },
  },
  {
    puckType: "BrandStoryBlock",
    sectionType: "brand_story",
    label: "Notre Histoire",
    defaultTitle: "À propos de la boutique",
    category: "content",
    defaultSettings: {
      heading: "Notre savoir-faire",
      bodyText: "Présentez l'histoire authentique de votre marque et vos engagements qualité.",
    },
  },
  {
    puckType: "ShowcaseVideoBlock",
    sectionType: "showcase_video",
    label: "Vidéo Vitrine",
    defaultTitle: "Vidéo Présentation",
    category: "content",
    defaultSettings: { title: "Découvrir en vidéo", videoUrl: "", muted: true },
  },
  {
    puckType: "VerifiedReviewsBlock",
    sectionType: "verified_reviews",
    label: "Avis Clients Vérifiés",
    defaultTitle: "Avis Clients",
    category: "trust",
    defaultSettings: { title: "Ce que disent nos clients", maxReviews: 6, filterMinRating: 4 },
  },
  {
    puckType: "DeliveryInfoBlock",
    sectionType: "delivery_info",
    label: "Livraison 69 Wilayas",
    defaultTitle: "Livraison & Tarifs",
    category: "trust",
    defaultSettings: { title: "Livraison dans les 69 wilayas", defaultTimeframe: "24h - 72h" },
  },
  {
    puckType: "ReturnPolicyBlock",
    sectionType: "return_policy",
    label: "Retours & Garantie",
    defaultTitle: "Politique de Retour",
    category: "trust",
    defaultSettings: {
      title: "Retours & Échanges",
      delayDays: 14,
      conditions: "Échange ou remboursement sous 14 jours sur présentation du reçu.",
      returnShippingFeeBy: "seller",
    },
  },
  {
    puckType: "FaqAccordionBlock",
    sectionType: "faq_accordion",
    label: "Questions Fréquentes",
    defaultTitle: "FAQ",
    category: "trust",
    defaultSettings: { title: "Questions fréquentes", items: [] },
  },
  {
    puckType: "ContactFooterBlock",
    sectionType: "contact_footer",
    label: "Pied de Page & Contact",
    defaultTitle: "Contact & Horaires",
    category: "trust",
    defaultSettings: { workingHours: "Sam - Jeu : 09h00 - 18h00" },
  },
  ...EDITORIAL_PUCK_DOMAIN_REGISTRY,
];

export function isDomainPuckComponentType(
  type: string
): type is OlmartDomainComponentType {
  return Object.prototype.hasOwnProperty.call(PUCK_TYPE_TO_OLMART_SECTION, type);
}

export function isStructuralPuckComponentType(
  type: string
): type is OlmartStructuralComponentType {
  return (OLMART_STRUCTURAL_COMPONENT_TYPES as readonly string[]).includes(type);
}

export function isAllowedOlmartPuckType(type: string): type is OlmartPuckComponentType {
  return OLMART_ALLOWED_PUCK_COMPONENTS.has(type);
}

export function resolvePuckTypeFromSectionType(
  sectionType: CustomPageSectionType
): OlmartDomainComponentType {
  return OLMART_SECTION_TO_PUCK_TYPE[sectionType] || "HeroBannerBlock";
}
