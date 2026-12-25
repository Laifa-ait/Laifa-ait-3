import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check, Loader2, AlertCircle, ExternalLink, ShieldCheck, Command,
  WifiOff, Clock, History, MoreHorizontal, Megaphone, UploadCloud, Save, Lock, Moon, Sun,
} from "lucide-react";
import { SaveStatus } from "../../hooks/useStudioSaveManager";
import { useStudioStore } from "../../store/useStudioStore";

interface StudioTopBarRightActionsProps {
  saveStatus: SaveStatus;
  shopSlug?: string;
  sellerId?: string;
  isPublished: boolean;
  hasActiveSubscription?: boolean;
  onOpenSubscriptionModal?: () => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  onOpenHistory?: () => void;
  onOpenAudit?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenSponsorships?: () => void;
  onOpenPublishModal: () => void;
}

export const StudioTopBarRightActions: React.FC<StudioTopBarRightActionsProps> = ({
  saveStatus, shopSlug, sellerId, isPublished,
  hasActiveSubscription = true, onOpenSubscriptionModal,
  onSaveDraft, onOpenHistory, onOpenAudit, onOpenCommandPalette,
  onOpenSponsorships, onOpenPublishModal,
}) => {
  const navigate = useNavigate();
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const studioTheme = useStudioStore((s) => s.studioTheme);
  const toggleStudioTheme = useStudioStore((s) => s.toggleStudioTheme);

  const handleOpenStorefront = async () => {
    const targetIdentifier = shopSlug || sellerId;
    if (!targetIdentifier) return;
    if ((saveStatus === "unsaved" || saveStatus === "error") && onSaveDraft) {
      await onSaveDraft();
    }
    navigate(`/store/${targetIdentifier}?preview=draft`);
  };

  const renderSaveStatus = () => {
    if (saveStatus === "saving" || saveStatus === "retrying") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--studio-amber)] whitespace-nowrap shrink-0">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span className="hidden xl:inline">{saveStatus === "retrying" ? "Nouvelle tentative..." : "Enregistrement..."}</span>
        </span>
      );
    }
    if (saveStatus === "unsaved") {
      return (
        <button
          type="button" onClick={() => { void onSaveDraft?.(); }} title="Sauvegarder les modifications"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--studio-focus)] hover:opacity-80 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Clock className="w-3.5 h-3.5" /><span className="hidden xl:inline">Non enregistré</span>
        </button>
      );
    }
    if (saveStatus === "conflict") {
      return (
        <button
          type="button" data-testid="topbar-save-status-conflict"
          onClick={() => {
            const banner = document.querySelector<HTMLElement>('[data-testid="studio-conflict-banner"]');
            banner?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            banner?.querySelector<HTMLButtonElement>("button")?.focus();
          }}
          title="Conflit de version"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--studio-amber)] cursor-pointer whitespace-nowrap shrink-0"
        >
          <AlertCircle className="w-3.5 h-3.5" /><span className="hidden xl:inline">Conflit</span>
        </button>
      );
    }
    if (saveStatus === "offline" || saveStatus === "error") {
      return (
        <button
          type="button" onClick={() => { void onSaveDraft?.(); }} title="Cliquer pour relancer la sauvegarde"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--studio-red)] cursor-pointer whitespace-nowrap shrink-0"
        >
          {saveStatus === "offline" ? <WifiOff className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          <span className="hidden xl:inline">{saveStatus === "offline" ? "Hors ligne" : "Erreur"}</span>
        </button>
      );
    }
    return (
      <span data-testid="topbar-save-status-saved" className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--studio-muted)] whitespace-nowrap shrink-0">
        <Check className="w-3.5 h-3.5 text-[var(--studio-green)]" /><span className="hidden xl:inline">Brouillon enregistré</span>
      </span>
    );
  };

  const iconBtnCls =
    "h-7 w-7 rounded-md border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] hover:text-[var(--studio-black)] flex items-center justify-center transition-colors cursor-pointer shrink-0";

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {renderSaveStatus()}
      <span className="h-4 w-px bg-[var(--studio-border)] hidden sm:block mx-0.5" aria-hidden="true" />

      <button
        type="button"
        data-testid="topbar-studio-theme-toggle"
        aria-pressed={studioTheme === "dark"}
        aria-label={studioTheme === "dark" ? "Activer le thème clair du Studio" : "Activer le thème sombre du Studio"}
        title={studioTheme === "dark" ? "Studio Clair (Ctrl+Shift+L)" : "Studio Sombre (Ctrl+Shift+L)"}
        onClick={toggleStudioTheme}
        className={iconBtnCls}
      >
        {studioTheme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
      </button>

      {onOpenHistory && (
        <button type="button" onClick={onOpenHistory} data-testid="topbar-history-btn" title="Historique des versions publiées" aria-label="Historique des versions" className={iconBtnCls}>
          <History className="w-3.5 h-3.5" />
        </button>
      )}

      {onOpenAudit && (
        <button
          type="button" onClick={onOpenAudit} data-testid="topbar-audit-btn" title="Audit Qualité & Accessibilité"
          className="hidden sm:inline-flex h-7 px-2 rounded-md border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] hover:text-[var(--studio-black)] text-[11px] font-medium items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-3.5 h-3.5" /><span>Audit</span>
        </button>
      )}

      {onOpenCommandPalette && (
        <button
          type="button" onClick={onOpenCommandPalette} data-testid="topbar-cmd-btn" title="Palette de commandes (Ctrl+K)"
          className="hidden lg:inline-flex h-7 px-2 rounded-md border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-muted)] hover:text-[var(--studio-black)] text-[10.5px] font-mono font-medium items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Command className="w-3 h-3" /><span>K</span>
        </button>
      )}

      {(shopSlug || sellerId) && (
        <button
          type="button" onClick={handleOpenStorefront} data-testid="topbar-view-store-btn" title="Voir la boutique en direct" aria-label="Ouvrir la boutique publique"
          className="h-7 px-2 rounded-md border border-[var(--studio-border)] text-[var(--studio-text)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" /><span className="hidden xl:inline">Voir</span>
        </button>
      )}

      {onOpenSponsorships && (
        <div className="relative">
          <button type="button" onClick={() => setMoreMenuOpen((prev) => !prev)} aria-label="Plus d'options" className={iconBtnCls}>
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {moreMenuOpen && (
            <div className="absolute end-0 mt-1.5 w-52 studio-chrome-popover rounded-xl py-1 z-50" onMouseLeave={() => setMoreMenuOpen(false)}>
              <button
                type="button" onClick={() => { setMoreMenuOpen(false); onOpenSponsorships(); }}
                className="w-full px-3 py-2 text-start text-[12px] font-medium text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)] flex items-center gap-2 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 text-[var(--studio-muted)]" /><span>Promouvoir la boutique</span>
              </button>
            </div>
          )}
        </div>
      )}

      {onSaveDraft && (
        <button
          type="button" data-testid="topbar-save-btn" disabled={saveStatus === "saving" || saveStatus === "retrying"} onClick={() => { void onSaveDraft(); }}
          title="Enregistrer le brouillon maintenant"
          className="h-7 px-2.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-black)] text-[11.5px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-55"
        >
          <Save className="w-3.5 h-3.5" /><span>Enregistrer</span>
        </button>
      )}

      <button
        type="button" data-testid="topbar-publish-btn"
        onClick={() => {
          if (!hasActiveSubscription && onOpenSubscriptionModal) { onOpenSubscriptionModal(); return; }
          onOpenPublishModal();
        }}
        title={!hasActiveSubscription ? "Abonnement mensuel ou annuel requis pour publier" : undefined}
        className={`h-7 px-3 rounded-md text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          !hasActiveSubscription
            ? "bg-[#D91E49] hover:bg-[#B8163B] text-white"
            : "bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-white)]"
        }`}
      >
        {!hasActiveSubscription ? <Lock className="w-3.5 h-3.5" /> : <UploadCloud className="w-3.5 h-3.5" />}
        <span>{!hasActiveSubscription ? "Publier (Abo)" : isPublished ? "Mettre à jour" : "Publier"}</span>
      </button>
    </div>
  );
};
