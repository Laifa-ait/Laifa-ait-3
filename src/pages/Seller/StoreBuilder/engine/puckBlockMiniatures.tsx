import React from "react";
import { EDITORIAL_PUCK_MINIATURES } from "./editorialPuckMeta";
import { ATELIER_PUCK_MINIATURES } from "./atelierBlockMiniatures";
import { ATOMIC_PUCK_MINIATURES } from "./atomicBlockMiniatures";

export interface PuckBlockVisualMeta { title: string; subtitle: string; renderSvg: () => React.ReactNode; }

const STROKE = "var(--studio-black, #0F172A)";
const ACCENT = "var(--studio-focus, #005BD3)";
const MUTED = "var(--studio-border-strong, #CBD5E1)";
const SOFT = "var(--studio-highlight-soft, #EFF6FF)";
const SURFACE = "var(--studio-surface-elevated, #FFFFFF)";

export const PUCK_BLOCK_MINIATURES: Record<string, PuckBlockVisualMeta> = {
  SectionContainer: {
    title: "Conteneur & Cadre",
    subtitle: "Fond, largeur et marges",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="3" y="4" width="58" height="32" rx="4" fill={SOFT} stroke={ACCENT} strokeWidth="1.5" strokeDasharray="3 2" />
        <rect x="10" y="11" width="44" height="18" rx="2" fill={SURFACE} stroke={MUTED} strokeWidth="1.2" />
      </svg>
    ),
  },
  ColumnsGrid: {
    title: "Grille Multi-Colonnes",
    subtitle: "2 ou 3 colonnes glisser-déposer",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="6" width="17" height="28" rx="3" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <rect x="23.5" y="6" width="17" height="28" rx="3" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <rect x="43" y="6" width="17" height="28" rx="3" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
      </svg>
    ),
  },
  RichEditorialText: {
    title: "Éditorial & Produits",
    subtitle: "Texte enrichi et visuel",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="6" width="32" height="4" rx="1.5" fill={STROKE} />
        <rect x="4" y="13" width="28" height="2.5" rx="1" fill={MUTED} />
        <rect x="4" y="18" width="24" height="2.5" rx="1" fill={MUTED} />
        <rect x="4" y="25" width="16" height="7" rx="2" fill={ACCENT} />
        <rect x="40" y="6" width="20" height="26" rx="3" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
      </svg>
    ),
  },
  SpacerBlock: {
    title: "Espacement & Filet",
    subtitle: "Respiration et ligne fine",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <line x1="6" y1="20" x2="58" y2="20" stroke={ACCENT} strokeWidth="1.6" />
        <path d="M32 7v7m-3-3 3 3 3-3M32 33v-7m-3 3 3-3 3 3" stroke={STROKE} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  HeroBannerBlock: {
    title: "Bannière principale",
    subtitle: "Couverture & appel à l'action",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="3" y="4" width="58" height="32" rx="4" fill={STROKE} />
        <rect x="9" y="12" width="28" height="4" rx="1.5" fill={SURFACE} />
        <rect x="9" y="19" width="20" height="2.5" rx="1" fill={MUTED} />
        <rect x="9" y="25" width="16" height="6" rx="2" fill={ACCENT} />
      </svg>
    ),
  },
  PromoCarouselBlock: {
    title: "Carrousel promo",
    subtitle: "Slides offres & campagnes",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="8" y="6" width="48" height="23" rx="3" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <circle cx="27" cy="34" r="2" fill={ACCENT} />
        <circle cx="33" cy="34" r="1.5" fill={MUTED} />
        <circle cx="38" cy="34" r="1.5" fill={MUTED} />
      </svg>
    ),
  },
  KineticMarqueeBlock: {
    title: "Bandeau défilant",
    subtitle: "Annonce défilante continue",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="3" y="13" width="58" height="14" rx="3" fill={STROKE} />
        <rect x="8" y="18.5" width="14" height="3" rx="1.5" fill={SURFACE} />
        <rect x="26" y="18.5" width="14" height="3" rx="1.5" fill={ACCENT} />
        <rect x="44" y="18.5" width="12" height="3" rx="1.5" fill={SURFACE} />
      </svg>
    ),
  },
  FeaturedProductsBlock: {
    title: "Produits vedettes",
    subtitle: "Grille live catalogue vendeur",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="5" width="16" height="22" rx="2.5" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
        <rect x="24" y="5" width="16" height="22" rx="2.5" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <rect x="44" y="5" width="16" height="22" rx="2.5" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
        <rect x="4" y="30" width="12" height="3" rx="1" fill={STROKE} />
        <rect x="24" y="30" width="12" height="3" rx="1" fill={ACCENT} />
        <rect x="44" y="30" width="12" height="3" rx="1" fill={STROKE} />
      </svg>
    ),
  },
  NewArrivalsBlock: {
    title: "Nouveautés",
    subtitle: "Derniers articles publiés",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="5" y="7" width="24" height="26" rx="3" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <rect x="35" y="7" width="24" height="26" rx="3" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
        <rect x="9" y="11" width="10" height="4" rx="1.5" fill={ACCENT} />
      </svg>
    ),
  },
  BestSellersBlock: {
    title: "Meilleures ventes",
    subtitle: "Top conversions boutique",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="6" y="18" width="14" height="16" rx="2" fill={MUTED} />
        <rect x="25" y="8" width="14" height="26" rx="2" fill={ACCENT} />
        <rect x="44" y="14" width="14" height="20" rx="2" fill={STROKE} />
      </svg>
    ),
  },
  ProductGridBlock: {
    title: "Catalogue",
    subtitle: "Grille filtrable & tri",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        {[0, 1].map((r) =>
          [0, 1, 2].map((c) => (
            <rect key={`${r}-${c}`} x={6 + c * 18} y={6 + r * 15} width="14" height="11" rx="2" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
          ))
        )}
      </svg>
    ),
  },
  FeaturedCategoriesBlock: {
    title: "Catégories",
    subtitle: "Navigation visuelle rayons",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <circle cx="14" cy="18" r="8" fill={SOFT} stroke={ACCENT} strokeWidth="1.3" />
        <circle cx="32" cy="18" r="8" fill={SOFT} stroke={MUTED} strokeWidth="1.3" />
        <circle cx="50" cy="18" r="8" fill={SOFT} stroke={MUTED} strokeWidth="1.3" />
        <rect x="9" y="30" width="10" height="2.5" rx="1" fill={STROKE} />
        <rect x="27" y="30" width="10" height="2.5" rx="1" fill={MUTED} />
        <rect x="45" y="30" width="10" height="2.5" rx="1" fill={MUTED} />
      </svg>
    ),
  },
  CuratedCollectionsBlock: {
    title: "Collections",
    subtitle: "Sélections thématiques",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="6" width="26" height="28" rx="3" fill={STROKE} />
        <rect x="34" y="6" width="26" height="12" rx="2.5" fill={SOFT} stroke={ACCENT} strokeWidth="1.3" />
        <rect x="34" y="22" width="26" height="12" rx="2.5" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
      </svg>
    ),
  },
  BrandStoryBlock: {
    title: "Notre Histoire",
    subtitle: "Manifeste & image de marque",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="6" width="24" height="28" rx="3" fill={SOFT} stroke={MUTED} strokeWidth="1.2" />
        <rect x="33" y="9" width="24" height="4" rx="1.5" fill={STROKE} />
        <rect x="33" y="17" width="22" height="2.5" rx="1" fill={MUTED} />
        <rect x="33" y="22" width="18" height="2.5" rx="1" fill={MUTED} />
      </svg>
    ),
  },
  ShowcaseVideoBlock: {
    title: "Vidéo vitrine",
    subtitle: "Démonstration produit",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="6" y="5" width="52" height="30" rx="4" fill={STROKE} />
        <polygon points="28,14 28,26 40,20" fill={SURFACE} />
      </svg>
    ),
  },
  VerifiedReviewsBlock: {
    title: "Avis vérifiés",
    subtitle: "Preuve sociale clients DZ",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="4" y="7" width="26" height="26" rx="3" fill={SURFACE} stroke={MUTED} strokeWidth="1.2" />
        <rect x="34" y="7" width="26" height="26" rx="3" fill={SURFACE} stroke={MUTED} strokeWidth="1.2" />
        <rect x="8" y="12" width="14" height="3" rx="1" fill={ACCENT} />
        <rect x="38" y="12" width="14" height="3" rx="1" fill={ACCENT} />
      </svg>
    ),
  },
  DeliveryInfoBlock: {
    title: "Livraison",
    subtitle: "Tarifs 69 wilayas & paiement",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="6" y="11" width="32" height="16" rx="2.5" fill={SOFT} stroke={ACCENT} strokeWidth="1.4" />
        <path d="M38 15h11l6 6v6H38z" fill={STROKE} />
        <circle cx="17" cy="29" r="3.5" fill={STROKE} />
        <circle cx="46" cy="29" r="3.5" fill={STROKE} />
      </svg>
    ),
  },
  ReturnPolicyBlock: {
    title: "Retours & échanges",
    subtitle: "Garanties acheteur",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <path d="M32 6 50 13v9c0 8-7.5 12-18 14-10.5-2-18-6-18-14v-9z" fill={SOFT} stroke={ACCENT} strokeWidth="1.5" />
        <path d="M25 20l4.5 4.5L39 15" fill="none" stroke={STROKE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  FaqAccordionBlock: {
    title: "Questions FAQ",
    subtitle: "Accordéon réponses rapides",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="6" y="6" width="52" height="7" rx="2" fill={SOFT} stroke={ACCENT} strokeWidth="1.2" />
        <rect x="6" y="16.5" width="52" height="7" rx="2" fill={SURFACE} stroke={MUTED} strokeWidth="1.2" />
        <rect x="6" y="27" width="52" height="7" rx="2" fill={SURFACE} stroke={MUTED} strokeWidth="1.2" />
      </svg>
    ),
  },
  ContactFooterBlock: {
    title: "Contact & pied de page",
    subtitle: "Horaires, adresse & réseaux",
    renderSvg: () => (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="3" y="14" width="58" height="22" rx="3" fill={STROKE} />
        <rect x="9" y="20" width="16" height="3" rx="1" fill={SURFACE} />
        <rect x="32" y="20" width="22" height="3" rx="1" fill={MUTED} />
        <rect x="9" y="27" width="45" height="2" rx="1" fill={ACCENT} />
      </svg>
    ),
  },
  ...EDITORIAL_PUCK_MINIATURES,
  ...ATELIER_PUCK_MINIATURES,
  ...ATOMIC_PUCK_MINIATURES,
};
