import React from "react";
import { ExternalLink, Eye, History, Megaphone, Moon, Pencil, ShieldCheck, Sun } from "lucide-react";
import { useStudioStore } from "../../store/useStudioStore";

interface StudioMobileMenuActionsProps {
  canViewStore: boolean;
  onViewStore: () => void;
  onOpenHistory?: () => void;
  onOpenAudit?: () => void;
  onOpenSponsorships?: () => void;
  onClose: () => void;
}

/**
 * Brings desktop topbar tools (live storefront preview, version history,
 * quality audit, Studio dark theme, interactive mode, sponsorships) into the mobile drawer.
 */
export const StudioMobileMenuActions: React.FC<StudioMobileMenuActionsProps> = ({
  canViewStore,
  onViewStore,
  onOpenHistory,
  onOpenAudit,
  onOpenSponsorships,
  onClose,
}) => {
  const studioTheme = useStudioStore((s) => s.studioTheme);
  const toggleStudioTheme = useStudioStore((s) => s.toggleStudioTheme);
  const isInteractiveMode = useStudioStore((s) => s.isInteractiveMode);
  const toggleInteractiveMode = useStudioStore((s) => s.toggleInteractiveMode);

  const btnCls =
    "w-full min-h-[40px] px-3 rounded-lg text-[13px] font-medium flex items-center gap-2.5 text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)] transition-colors cursor-pointer";

  return (
    <div className="space-y-1 pt-2 border-t border-[var(--studio-border)]" data-testid="mobile-menu-quick-actions">
      <span className="block text-[11px] font-medium text-[var(--studio-muted)] px-3 pb-1">
        Outils &amp; Boutique
      </span>

      <button
        type="button"
        data-testid="mobile-menu-interactive-toggle"
        onClick={() => {
          toggleInteractiveMode();
          onClose();
        }}
        className={btnCls}
      >
        {isInteractiveMode ? <Pencil className="w-4 h-4 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
        <span>{isInteractiveMode ? "Revenir en édition" : "Aperçu client"}</span>
      </button>

      {canViewStore && (
        <button
          type="button"
          data-testid="mobile-menu-view-store-btn"
          onClick={() => {
            onViewStore();
          }}
          className={btnCls}
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>Voir la boutique en direct</span>
        </button>
      )}

      {onOpenHistory && (
        <button
          type="button"
          data-testid="mobile-menu-history-btn"
          onClick={() => {
            onClose();
            onOpenHistory();
          }}
          className={btnCls}
        >
          <History className="w-4 h-4 shrink-0" />
          <span>Historique des versions</span>
        </button>
      )}

      {onOpenAudit && (
        <button
          type="button"
          data-testid="mobile-menu-audit-btn"
          onClick={() => {
            onClose();
            onOpenAudit();
          }}
          className={btnCls}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Audit Qualité &amp; Accessibilité</span>
        </button>
      )}

      <button
        type="button"
        data-testid="mobile-menu-theme-toggle"
        onClick={toggleStudioTheme}
        className={btnCls}
      >
        {studioTheme === "dark" ? (
          <Sun className="w-4 h-4 shrink-0 text-amber-400" />
        ) : (
          <Moon className="w-4 h-4 shrink-0" />
        )}
        <span>{studioTheme === "dark" ? "Studio Clair" : "Studio Sombre"}</span>
      </button>

      {onOpenSponsorships && (
        <button
          type="button"
          data-testid="mobile-menu-sponsorships-btn"
          onClick={() => {
            onClose();
            onOpenSponsorships();
          }}
          className={btnCls}
        >
          <Megaphone className="w-4 h-4 shrink-0" />
          <span>Promouvoir la boutique</span>
        </button>
      )}
    </div>
  );
};
