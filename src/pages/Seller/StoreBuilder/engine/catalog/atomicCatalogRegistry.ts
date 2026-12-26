import type { OlmartAtomicComponentType } from "../puckAtomic.types";
import {
  AtomHeadingConfig,
  AtomImageConfig,
  AtomTextConfig,
  AtomVideoConfig,
} from "./atomicTypographyMedia";
import {
  AtomBadgeConfig,
  AtomButtonConfig,
  AtomIconConfig,
  AtomShapeConfig,
} from "./atomicActionsAndShapes";
import {
  AtomAccordionConfig,
  AtomCardConfig,
  AtomCarouselConfig,
  AtomTabsConfig,
} from "./atomicCardAndDisclosure";
import {
  AtomCountdownConfig,
  AtomLeadFormConfig,
  AtomSocialEmbedConfig,
  AtomWilayaFinderConfig,
} from "./atomicCommerceWidgets";

export const OLMART_ATOMIC_COMPONENT_TYPES: readonly OlmartAtomicComponentType[] = [
  "AtomHeading", "AtomText", "AtomImage", "AtomVideo",
  "AtomButton", "AtomBadge", "AtomIcon", "AtomShape",
  "AtomCard", "AtomTabs", "AtomAccordion", "AtomCarousel",
  "AtomCountdown", "AtomLeadForm", "AtomWilayaFinder", "AtomSocialEmbed",
];

export const OLMART_ATOMIC_COMPONENTS = {
  AtomHeading: AtomHeadingConfig,
  AtomText: AtomTextConfig,
  AtomImage: AtomImageConfig,
  AtomVideo: AtomVideoConfig,
  AtomButton: AtomButtonConfig,
  AtomBadge: AtomBadgeConfig,
  AtomIcon: AtomIconConfig,
  AtomShape: AtomShapeConfig,
  AtomCard: AtomCardConfig,
  AtomTabs: AtomTabsConfig,
  AtomAccordion: AtomAccordionConfig,
  AtomCarousel: AtomCarouselConfig,
  AtomCountdown: AtomCountdownConfig,
  AtomLeadForm: AtomLeadFormConfig,
  AtomWilayaFinder: AtomWilayaFinderConfig,
  AtomSocialEmbed: AtomSocialEmbedConfig,
};

export const OLMART_ATOMIC_LABELS: Record<OlmartAtomicComponentType, string> = {
  AtomHeading: "Titre (Atom)",
  AtomText: "Paragraphe (Atom)",
  AtomImage: "Image (Atom)",
  AtomVideo: "Vidéo (Atom)",
  AtomButton: "Bouton (Atom)",
  AtomBadge: "Badge / Pilule (Atom)",
  AtomIcon: "Icône (Atom)",
  AtomShape: "Forme / SVG (Atom)",
  AtomCard: "Carte Liée Produit (Atom)",
  AtomTabs: "Onglets (Atom)",
  AtomAccordion: "Accordéon (Atom)",
  AtomCarousel: "Carrousel (Atom)",
  AtomCountdown: "Compte à rebours (Atom)",
  AtomLeadForm: "Formulaire / Newsletter (Atom)",
  AtomWilayaFinder: "Recherche Wilaya (Atom)",
  AtomSocialEmbed: "Lien Social Vérifié (Atom)",
};
