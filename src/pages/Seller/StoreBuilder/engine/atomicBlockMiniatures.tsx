import React from "react";
import type { PuckBlockVisualMeta } from "./puckBlockMiniatures";
import {
  OLMART_ATOMIC_COMPONENT_TYPES,
  OLMART_ATOMIC_LABELS,
} from "./catalog/atomicCatalogRegistry";

const ACCENT = "#005BD3";
const SOFT = "#EFF6FF";
const STROKE = "#0F172A";

const ATOMIC_SUBTITLES: Record<string, string> = {
  AtomHeading: "Titre libre ou {{product.name}}",
  AtomText: "Texte libre ou lié produit",
  AtomImage: "Photo ratio & {{product.image}}",
  AtomVideo: "YouTube/Vimeo nocookie & MP4",
  AtomButton: "CTA libre ou #product-id",
  AtomBadge: "Pilule promo ou prix DZD",
  AtomIcon: "16 icônes Lucide + cadre",
  AtomShape: "Vague, arche, blob SVG",
  AtomCard: "Carte produit composable",
  AtomTabs: "Onglets accessibles",
  AtomAccordion: "FAQ native <details>",
  AtomCarousel: "Galerie scroll-snap",
  AtomCountdown: "Timer offre limitée",
  AtomLeadForm: "Formulaire contact / aperçu",
  AtomWilayaFinder: "Recherche 69 wilayas COD",
  AtomSocialEmbed: "Lien social liste blanche",
};

const renderAtomicSvg = (key: string) => (
  <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
    <rect x="4" y="5" width="56" height="30" rx="5" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
    {key === "AtomCard" ? (
      <>
        <rect x="10" y="9" width="44" height="11" rx="2" fill="#FFFFFF" stroke={STROKE} strokeWidth="1" />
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
      subtitle: ATOMIC_SUBTITLES[type] || "Brique atomique Atelier",
      renderSvg: () => renderAtomicSvg(type),
    },
  ])
);
