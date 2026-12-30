import React from "react";
import type { DomainComponentMetadata } from "./adapters/section.adapter";
import type { PuckBlockVisualMeta } from "./puckBlockMiniatures";

export const EDITORIAL_PUCK_DOMAIN_REGISTRY: readonly DomainComponentMetadata[] = [
  {
    puckType: "LookbookHotspotsBlock",
    sectionType: "lookbook_hotspots",
    label: "Lookbook Interactif",
    defaultTitle: "Lookbook de la saison",
    category: "content",
    defaultSettings: {
      kicker: "Lookbook",
      title: "La silhouette en détail",
      layout: "split-side",
      aspectRatio: "16/10",
      imageSide: "start",
      hotspots: [],
    },
  },
  {
    puckType: "EditorialMosaicBlock",
    sectionType: "editorial_mosaic",
    label: "Mosaïque Éditoriale",
    defaultTitle: "Univers & matières",
    category: "content",
    defaultSettings: {
      kicker: "Sélection éditoriale",
      title: "Univers & matières",
      layout: "hero-left",
      textPlacement: "overlay",
      tiles: [],
    },
  },
];

const STROKE = "var(--studio-black, #0F172A)";
const ACCENT = "var(--studio-focus, #005BD3)";
const MUTED = "var(--studio-border-strong, #CBD5E1)";
const SOFT = "var(--studio-highlight-soft, #EFF6FF)";
const SURFACE = "var(--studio-surface-elevated, #FFFFFF)";

export const EDITORIAL_PUCK_MINIATURES: Record<string, PuckBlockVisualMeta> = {
  LookbookHotspotsBlock: {
    title: "Lookbook Interactif",
    subtitle: "Repères produit cliquables",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="5" width="36" height="30" rx="3" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
        <circle cx="16" cy="15" r="3.5" fill={ACCENT} stroke={SURFACE} strokeWidth="1.2" />
        <circle cx="28" cy="25" r="3.5" fill={STROKE} stroke={SURFACE} strokeWidth="1.2" />
        <rect x="44" y="8" width="16" height="10" rx="2" fill={SURFACE} stroke={ACCENT} strokeWidth="1.2" />
        <rect x="44" y="22" width="16" height="3" rx="1" fill={MUTED} />
        <rect x="44" y="28" width="12" height="3" rx="1" fill={MUTED} />
      </svg>
    ),
  },
  EditorialMosaicBlock: {
    title: "Mosaïque Éditoriale",
    subtitle: "Grille asymétrique magazine",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="5" width="31" height="30" rx="3" fill={STROKE} />
        <rect x="38" y="5" width="22" height="13.5" rx="2.5" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
        <rect x="38" y="21.5" width="22" height="13.5" rx="2.5" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
      </svg>
    ),
  },
};
