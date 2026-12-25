import React from "react";
import { Sparkles } from "lucide-react";

interface CanvasEmptyStateProps {
  isInteractiveMode: boolean;
}

export const CanvasEmptyState: React.FC<CanvasEmptyStateProps> = ({ isInteractiveMode }) => (
  <div className="p-14 text-center text-slate-500 space-y-3" data-testid="canvas-empty-state">
    <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
    <p className="font-bold text-sm text-slate-900">Votre page ne contient aucune section</p>
    <p className="text-xs text-slate-500 max-w-sm mx-auto">
      Ajoutez votre première section pour construire l&apos;aperçu de votre vitrine en direct.
    </p>
    {!isInteractiveMode && (
      <button
        type="button"
        data-testid="canvas-empty-add-section-btn"
        onClick={() => window.dispatchEvent(new CustomEvent("studio:open-add-section-modal"))}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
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
    className="mx-3 mt-3 px-4 py-3 rounded-xl border border-slate-200 bg-white/95 flex items-center justify-between gap-2"
    data-testid="canvas-custom-page-banner"
  >
    <div className="min-w-0">
      <span className="text-[11px] font-medium text-blue-600">
        Atelier · /store/{shopSlug || "boutique"}/p/{pageSlug}
      </span>
      <h2 className="text-base font-bold text-slate-900 truncate">{title}</h2>
    </div>
    <button
      type="button"
      onClick={onReturnHome}
      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
    >
      Retour Accueil
    </button>
  </div>
);
