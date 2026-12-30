import React from "react";
import { Sparkles } from "lucide-react";

interface CanvasEmptyStateProps {
  isInteractiveMode: boolean;
}

export const CanvasEmptyState: React.FC<CanvasEmptyStateProps> = ({ isInteractiveMode }) => (
  <div className="p-14 text-center text-[var(--studio-muted)] space-y-3" data-testid="canvas-empty-state">
    <Sparkles className="w-8 h-8 text-[var(--studio-muted)] mx-auto" />
    <p className="font-bold text-sm text-[var(--studio-black)]">Votre page ne contient aucune section</p>
    <p className="text-xs text-[var(--studio-muted)] max-w-sm mx-auto">
      Ajoutez votre première section pour construire l&apos;aperçu de votre vitrine en direct.
    </p>
    {!isInteractiveMode && (
      <button
        type="button"
        data-testid="canvas-empty-add-section-btn"
        onClick={() => window.dispatchEvent(new CustomEvent("studio:open-add-section-modal"))}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-white)] text-xs font-semibold transition-colors cursor-pointer"
      >
        + Ajouter une première section
      </button>
    )}
  </div>
);

interface CanvasCustomPageBannerProps {
  shopSlug?: string;
  pageSlug: string;
  title: string;
  onReturnHome: () => void;
}

export const CanvasCustomPageBanner: React.FC<CanvasCustomPageBannerProps> = ({
  shopSlug,
  pageSlug,
  title,
  onReturnHome,
}) => (
  <div
    className="mx-3 mt-3 px-4 py-3 rounded-xl border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] flex items-center justify-between gap-2"
    data-testid="canvas-custom-page-banner"
  >
    <div className="min-w-0">
      <span className="text-[11px] font-medium text-[var(--studio-focus)]">
        Atelier · /store/{shopSlug || "boutique"}/p/{pageSlug}
      </span>
      <h2 className="text-base font-bold text-[var(--studio-black)] truncate">{title}</h2>
    </div>
    <button
      type="button"
      onClick={onReturnHome}
      className="px-2.5 py-1.5 rounded-lg bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-xs font-semibold text-[var(--studio-text)] hover:text-[var(--studio-black)] cursor-pointer whitespace-nowrap shrink-0 transition-colors"
    >
      Retour Accueil
    </button>
  </div>
);
