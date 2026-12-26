import type { HeroLayoutModelId } from "../../../../domains/seller/customPage.types";

/**
 * Canonical ordered list of all 16 supported Hero layout variants.
 * Shared across storefront rendering, diagnostics, and Studio inspectors.
 */
export const ALL_HERO_LAYOUT_MODELS: readonly HeroLayoutModelId[] = [
  "cinema-full",
  "editorial-split",
  "arch-palace",
  "atelier-collage",
  "bento-hero",
  "full-bleed",
  "split",
  "minimal",
  "arch",
  "gallery",
  "diptych",
  "glass-dock",
  "product-spotlight",
  "magazine-ssense",
  "flash-offer",
  "lookbook-hotspots",
];

export function isKnownHeroLayoutModel(val: unknown): val is HeroLayoutModelId {
  return typeof val === "string" && (ALL_HERO_LAYOUT_MODELS as readonly string[]).includes(val);
}

/**
 * Maps legacy or editorial aliases to one of the 6 core Hero rendering engines.
 */
export function resolveHeroRenderEngine(
  layout: string
): "minimal" | "full-bleed" | "arch" | "gallery" | "diptych" | "split" {
  switch (layout) {
    case "minimal":
      return "minimal";
    case "cinema-full":
    case "full-bleed":
    case "glass-dock":
    case "magazine-ssense":
      return "full-bleed";
    case "arch-palace":
    case "arch":
      return "arch";
    case "atelier-collage":
    case "gallery":
    case "lookbook-hotspots":
      return "gallery";
    case "bento-hero":
    case "diptych":
    case "flash-offer":
      return "diptych";
    case "editorial-split":
    case "split":
    case "product-spotlight":
    default:
      return "split";
  }
}
