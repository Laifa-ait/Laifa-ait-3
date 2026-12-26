import React from "react";
import type { PuckBlockVisualMeta } from "./puckBlockMiniatures";

const STROKE = "#0F172A";
const ACCENT = "#005BD3";
const SOFT = "#EFF6FF";

export const ATELIER_PUCK_MINIATURES: Record<string, PuckBlockVisualMeta> = {
  Frame: {
    title: "Frame (Auto-Layout)",
    subtitle: "Flexbox direction, gap et sticky",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="5" width="56" height="30" rx="4" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <rect x="9" y="11" width="20" height="18" rx="2.5" fill="#FFFFFF" stroke={STROKE} strokeWidth="1.1" />
        <rect x="35" y="11" width="20" height="18" rx="2.5" fill="#FFFFFF" stroke={STROKE} strokeWidth="1.1" />
      </svg>
    ),
  },
  Grid: {
    title: "Grid (CSS / Subgrid)",
    subtitle: "Colonnes desktop / tablette / mobile",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="5" width="17" height="13" rx="2" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
        <rect x="23.5" y="5" width="17" height="13" rx="2" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
        <rect x="43" y="5" width="17" height="13" rx="2" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
        <rect x="4" y="22" width="36.5" height="13" rx="2" fill="#FFFFFF" stroke={STROKE} strokeWidth="1.2" />
        <rect x="43" y="22" width="17" height="13" rx="2" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
      </svg>
    ),
  },
  ArtboardOverlay: {
    title: "Calque Libre",
    subtitle: "Scène bornée pour superpositions",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="56" height="32" rx="4" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" strokeDasharray="3 2" />
        <rect x="10" y="10" width="26" height="18" rx="2.5" fill="#FFFFFF" stroke={STROKE} strokeWidth="1.1" />
        <rect x="28" y="16" width="26" height="14" rx="2.5" fill={ACCENT} opacity="0.25" stroke={ACCENT} strokeWidth="1.2" />
      </svg>
    ),
  },
  OverlayItem: {
    title: "Élément Libre",
    subtitle: "Position X/Y %, z-index et rotation",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="18" y="9" width="28" height="22" rx="3" transform="rotate(-6 32 20)" fill={SOFT} stroke={ACCENT} strokeWidth="1.5" />
        <circle cx="18" cy="11" r="2.5" fill={STROKE} />
      </svg>
    ),
  },
};
