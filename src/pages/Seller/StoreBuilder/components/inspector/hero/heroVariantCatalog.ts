import type { HeroLayoutModelId } from "../../../../../../domains/seller/customPage.types";
import { ALL_HERO_LAYOUT_MODELS } from "../../../../../../components/Store/sections/hero/heroLayoutModels";

export { ALL_HERO_LAYOUT_MODELS };

export type HeroVariantCategory = "essential" | "editorial" | "commerce" | "immersive";

export interface HeroVariantDefinition {
  id: HeroLayoutModelId;
  label: string;
  description: string;
  category: HeroVariantCategory;
  isFullBleed: boolean;
  isSplitLike: boolean;
  isQuickStart?: boolean;
  testId: string;
}

export const HERO_VARIANT_CATALOG: readonly HeroVariantDefinition[] = [
  {
    id: "cinema-full",
    label: "Plein bord cinéma",
    description: "Image bord à bord avec voile adaptatif et appel à l'action net.",
    category: "essential",
    isFullBleed: true,
    isSplitLike: false,
    isQuickStart: true,
    testId: "hero-variant-full-bleed",
  },
  {
    id: "editorial-split",
    label: "Split 50/50",
    description: "Photo éditoriale d'un côté, typographie épurée de l'autre.",
    category: "essential",
    isFullBleed: false,
    isSplitLike: true,
    isQuickStart: true,
    testId: "hero-variant-split",
  },
  {
    id: "minimal",
    label: "Minimal typographique",
    description: "Fond de thème, titre éditorial centré et respiration maximale.",
    category: "essential",
    isFullBleed: false,
    isSplitLike: false,
    isQuickStart: true,
    testId: "hero-variant-minimal",
  },
  {
    id: "arch-palace",
    label: "Arche Palais",
    description: "Cadre photo en arche architecturale inspiré des maisons de luxe.",
    category: "editorial",
    isFullBleed: false,
    isSplitLike: true,
    testId: "hero-variant-arch-palace",
  },
  {
    id: "atelier-collage",
    label: "Collage Atelier",
    description: "Composition multi-visuels en galerie éditoriale superposée.",
    category: "editorial",
    isFullBleed: false,
    isSplitLike: false,
    testId: "hero-variant-atelier-collage",
  },
  {
    id: "bento-hero",
    label: "Bento Diptyque",
    description: "Grille asymétrique moderne mettant deux visuels en valeur.",
    category: "commerce",
    isFullBleed: false,
    isSplitLike: false,
    testId: "hero-variant-bento-hero",
  },
  {
    id: "full-bleed",
    label: "Couverture intégrale",
    description: "Format héro plein écran pour lancements et campagnes visuelles.",
    category: "immersive",
    isFullBleed: true,
    isSplitLike: false,
    testId: "hero-variant-alias-full-bleed",
  },
  {
    id: "split",
    label: "Duo asymétrique",
    description: "Équilibre photo et message commercial adaptable sur mobile.",
    category: "essential",
    isFullBleed: false,
    isSplitLike: true,
    testId: "hero-variant-alias-split",
  },
  {
    id: "arch",
    label: "Arche Classique",
    description: "Silhouette arrondie douce dédiée à la mode et la parfumerie.",
    category: "editorial",
    isFullBleed: false,
    isSplitLike: true,
    testId: "hero-variant-arch",
  },
  {
    id: "gallery",
    label: "Galerie Cadre",
    description: "Vitrine photo avec cartouche éditorial ancré ou flottant.",
    category: "editorial",
    isFullBleed: false,
    isSplitLike: false,
    testId: "hero-variant-gallery",
  },
  {
    id: "diptych",
    label: "Diptyque Double",
    description: "Double panneau visuel côte à côte pour collections saisonnières.",
    category: "commerce",
    isFullBleed: false,
    isSplitLike: false,
    testId: "hero-variant-diptych",
  },
  {
    id: "glass-dock",
    label: "Dock Verre",
    description: "Plein bord immersif avec carte translucide effet glassmorphism.",
    category: "immersive",
    isFullBleed: true,
    isSplitLike: false,
    testId: "hero-variant-glass-dock",
  },
  {
    id: "product-spotlight",
    label: "Focus Produit",
    description: "Mise en avant directe d'un article phare avec preuve sociale.",
    category: "commerce",
    isFullBleed: false,
    isSplitLike: true,
    testId: "hero-variant-product-spotlight",
  },
  {
    id: "magazine-ssense",
    label: "Magazine Brut",
    description: "Direction artistique plein cadre à fort contraste éditorial.",
    category: "immersive",
    isFullBleed: true,
    isSplitLike: false,
    testId: "hero-variant-magazine-ssense",
  },
  {
    id: "flash-offer",
    label: "Offre Flash",
    description: "Double visuel rythmé conçu pour promotions limitées.",
    category: "commerce",
    isFullBleed: false,
    isSplitLike: false,
    testId: "hero-variant-flash-offer",
  },
  {
    id: "lookbook-hotspots",
    label: "Lookbook Interactif",
    description: "Galerie éditoriale pensée pour associer les looks aux produits.",
    category: "editorial",
    isFullBleed: false,
    isSplitLike: false,
    testId: "hero-variant-lookbook-hotspots",
  },
];

export const QUICK_START_HERO_VARIANTS: readonly HeroVariantDefinition[] =
  HERO_VARIANT_CATALOG.filter((item) => item.isQuickStart);

export const EXTENDED_HERO_VARIANTS: readonly HeroVariantDefinition[] =
  HERO_VARIANT_CATALOG.filter((item) => !item.isQuickStart);

export function resolveHeroVariantDefinition(layout: HeroLayoutModelId): HeroVariantDefinition {
  return HERO_VARIANT_CATALOG.find((v) => v.id === layout) || HERO_VARIANT_CATALOG[1];
}
