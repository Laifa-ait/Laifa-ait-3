import React from "react";
import type { PuckBlockVisualMeta } from "./puckBlockMiniatures";
import {
  OLMART_ATOMIC_COMPONENT_TYPES,
  OLMART_ATOMIC_LABELS,
} from "./catalog/atomicComponentTypes";

const ACCENT = "var(--studio-focus, #005BD3)";
const SOFT = "var(--studio-highlight-soft, #EFF6FF)";
const STROKE = "var(--studio-black, #0F172A)";
const SURFACE = "var(--studio-surface-elevated, #FFFFFF)";

const ATOMIC_SUBTITLES: Record<string, string> = {
  AtomHeading: "Titre libre ou nom du produit",
  AtomText: "Paragraphe libre ou fiche produit",
  AtomImage: "Photo et cadrage produit",
  AtomVideo: "YouTube, Vimeo ou vidéo MP4",
  AtomButton: "Bouton d'action ou lien produit",
  AtomBadge: "Étiquette promo ou prix DZD",
  AtomIcon: "Icône avec cadre personnalisable",
  AtomShape: "Vague, arche ou séparation décorative",
  AtomCard: "Carte produit personnalisable",
  AtomTabs: "Onglets interactifs",
  AtomAccordion: "Questions-réponses dépliables",
  AtomCarousel: "Galerie d'images défilante",
  AtomCountdown: "Compteur d'offre limitée",
  AtomLeadForm: "Formulaire de contact ou d'inscription",
  AtomWilayaFinder: "Recherche livraison 69 wilayas",
  AtomSocialEmbed: "Lien réseau social vérifié",
};

const renderAtomicSvg = (key: string) => (
  <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
    <rect x="4" y="5" width="56" height="30" rx="5" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
    {key === "AtomCard" ? (
      <>
        <rect x="10" y="9" width="44" height="11" rx="2" fill={SURFACE} stroke={STROKE} strokeWidth="1" />
        <rect x="10" y="23" width="28" height="3" rx="1" fill={STROKE} />
        <rect x="10" y="28" width="16" height="3" rx="1" fill={ACCENT} />
      </>
    ) : (
      <rect x="14" y="16" width="36" height="8" rx="3" fill={STROKE} opacity="0.82" />
    )}
  </svg>
);

export const ATOMIC_PUCK_MINIATURES: Record<string, PuckBlockVisualMeta> = Object.fromEntries(
  OLMART_ATOMIC_COMPONENT_TYPES.map((type) => [
    type,
    {
      title: OLMART_ATOMIC_LABELS[type],
      subtitle: ATOMIC_SUBTITLES[type] || "Élément personnalisable",
      renderSvg: () => renderAtomicSvg(type),
    },
  ])
);
