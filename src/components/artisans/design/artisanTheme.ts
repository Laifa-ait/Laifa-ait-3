import { ArtisanTrade } from "../../../types/artisan";

/**
 * Centralized Design Tokens for Olma Artisans.
 * Palette: Jaune Chantier (#F2A900), Orange Sécurité (#E85D04), Anthracite Métal (#1E242B), Gris Béton (#5C6670), Blanc Plâtre (#F5F6F7).
 */
export const ARTISAN_UI = {
  container: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full",
  canvas:
    "oa-artisan-theme min-h-screen bg-[var(--oa-canvas)] text-[var(--oa-ink)] flex flex-col font-sans antialiased selection:bg-[var(--oa-surface-tint)] selection:text-[var(--oa-ink)]",
  sectionHeading:
    "font-display text-[22px] sm:text-[26px] font-bold text-[var(--oa-ink)] tracking-[-0.025em] leading-[1.15]",
  sectionSubtitle:
    "text-xs sm:text-[13.5px] text-[var(--oa-ink-muted)] leading-relaxed",
  sectionLink:
    "inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[var(--oa-accent)] hover:text-[var(--oa-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0",
  card:
    "bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] hover:border-[var(--oa-gold)]/70 hover:shadow-[var(--oa-shadow-card-hover)] transition-all duration-200",
  subtlePanel:
    "bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)]",
  primaryBtn:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--oa-accent)] hover:bg-[var(--oa-accent-hover)] active:scale-[0.99] text-[#F5F6F7] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--oa-gold)] focus-visible:ring-offset-2",
  secondaryBtn:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--oa-surface)] hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink)] border border-[var(--oa-border-strong)] hover:border-[var(--oa-gold)] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--oa-gold)] focus-visible:ring-offset-2",
  filterControl:
    "h-9 px-3.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--oa-gold)]",
  filterIdle:
    "bg-[var(--oa-surface)] text-[var(--oa-ink-muted)] border-[var(--oa-border-strong)] hover:border-[var(--oa-gold)] hover:text-[var(--oa-ink)]",
  filterActive:
    "bg-[var(--oa-surface-dark)] text-[#F5F6F7] border-[var(--oa-gold)] ring-1 ring-[var(--oa-gold)]",
  heroMesh: "bg-[var(--oa-surface-dark)]",
  bannerMesh: "bg-[var(--oa-surface-dark)]",
} as const;

export const ARTISAN_TRADE_SHORT_LABELS: Record<string, string> = {
  "plomberie-chauffage": "Plomberie",
  "electricite-batiment": "Électricité",
  "climatisation-froid": "Climatisation",
  "peinture-decoration": "Peinture",
  "menuiserie-bois-alu-pvc": "Menuiserie",
  "maconnerie-gros-oeuvre": "Maçonnerie",
  "carrelage-faience": "Carrelage",
  "platerie-faux-plafonds": "Plâtrerie",
  "reparation-electromenager": "Électroménager",
  "etancheite-isolation": "Étanchéité",
  "jardinage-espaces-verts": "Jardinage",
};

export function isExcludedArtisanTrade(trade: ArtisanTrade): boolean {
  const hay = `${trade.id} ${trade.slug} ${trade.name}`.toLowerCase();
  return hay.includes("serrur");
}

export function getArtisanTradeShortLabel(trade: ArtisanTrade): string {
  return (
    ARTISAN_TRADE_SHORT_LABELS[trade.id] ||
    ARTISAN_TRADE_SHORT_LABELS[trade.slug] ||
    trade.name.split(" ")[0]
  );
}
