import type { OlmartAtomicComponentType } from "../puckAtomic.types";

/**
 * Pure, React-free registry of Olmart's 16 atomic Atelier block types and labels.
 * Kept separate from `atomicCatalogRegistry.ts` to prevent circular imports between
 * `section.adapter.ts` and atomic view components (`puck.data.ts`).
 */
export const OLMART_ATOMIC_COMPONENT_TYPES: readonly OlmartAtomicComponentType[] = [
  "AtomHeading",
  "AtomText",
  "AtomImage",
  "AtomVideo",
  "AtomButton",
  "AtomBadge",
  "AtomIcon",
  "AtomShape",
  "AtomCard",
  "AtomTabs",
  "AtomAccordion",
  "AtomCarousel",
  "AtomCountdown",
  "AtomLeadForm",
  "AtomWilayaFinder",
  "AtomSocialEmbed",
];

export const OLMART_ATOMIC_LABELS: Record<OlmartAtomicComponentType, string> = {
  AtomHeading: "Titre",
  AtomText: "Paragraphe",
  AtomImage: "Image",
  AtomVideo: "Vidéo",
  AtomButton: "Bouton",
  AtomBadge: "Badge / Pilule",
  AtomIcon: "Icône",
  AtomShape: "Forme / Décoration",
  AtomCard: "Carte produit",
  AtomTabs: "Onglets",
  AtomAccordion: "Accordéon",
  AtomCarousel: "Galerie défilante",
  AtomCountdown: "Compte à rebours",
  AtomLeadForm: "Formulaire / Newsletter",
  AtomWilayaFinder: "Recherche wilaya",
  AtomSocialEmbed: "Lien social vérifié",
};
