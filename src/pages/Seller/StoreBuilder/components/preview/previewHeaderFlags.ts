import type { CustomPageSection } from "../../../../../domains/seller/customPage.types";

export interface HeaderPreviewFlags {
  transparentOverHero: boolean;
  hasMarqueeBelow: boolean;
}

/**
 * Shared header overlay flags for both the main canvas preview and the
 * synchronized mobile mirror so full-bleed heroes behave identically.
 */
export function resolveHeaderPreviewFlags(
  displayedSections: ReadonlyArray<CustomPageSection>,
  canvasViewMode: "home" | "category" | "collection" | "custom-page"
): HeaderPreviewFlags {
  const firstVisible = displayedSections.find((s) => s.isVisible !== false);
  const firstHeroLayout =
    firstVisible?.type === "hero_banner"
      ? (firstVisible.settings as { heroLayout?: string } | undefined)?.heroLayout || ""
      : "";
  const transparentOverHero =
    canvasViewMode === "home" &&
    firstVisible?.type === "hero_banner" &&
    firstHeroLayout === "cinema-full";
  const hasMarqueeBelow = displayedSections
    .slice(0, 3)
    .some((s) => s.isVisible !== false && s.type === "kinetic_marquee");
  return { transparentOverHero, hasMarqueeBelow };
}
