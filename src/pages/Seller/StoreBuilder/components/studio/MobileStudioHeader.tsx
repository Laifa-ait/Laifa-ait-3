import React from "react";
import { UploadCloud, Lock, Menu, ArrowLeft, Undo2, Redo2, AlertCircle, Loader2, Check, Clock, WifiOff, Save } from "lucide-react";
import { SaveStatus } from "../../hooks/useStudioSaveManager";

interface MobileStudioHeaderProps {
  shopName?: string;
  isPublished?: boolean;
  versionNumber?: number;
  hasActiveSubscription?: boolean;
  saveStatus?: SaveStatus;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  onPublish: () => void;
  onOpenMenu?: () => void;
  onExitStudio?: () => void;
}

function isDirtySaveStatus(status: SaveStatus): boolean {
  return status === "unsaved" || status === "error" || status === "offline" || status === "conflict";
}

export function confirmStudioExitIfDirty(saveStatus: SaveStatus): boolean {
  if (!isDirtySaveStatus(saveStatus) || typeof window === "undefined") return true;
  if (saveStatus === "conflict") {
    return window.confirm("Un conflit de version est en cours. Quitter le Studio quand même ?");
  }
  return window.confirm("Des modifications ne sont pas encore enregistrées. Quitter le Studio quand même ?");
}

export const MobileStudioHeader: React.FC<MobileStudioHeaderProps> = ({
  shopName,
  isPublished,
  versionNumber,
  hasActiveSubscription = true,
  saveStatus = "saved",
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onSaveDraft,
  onPublish,
  onOpenMenu,
  onExitStudio,
}) => {
  const handleBack = () => {
    if (!confirmStudioExitIfDirty(saveStatus)) return;
    if (onExitStudio) {
      onExitStudio();
    } else if (typeof window !== "undefined") {
      window.location.assign("/dashboard/seller");
    }
  };

  const renderMobileSaveStatus = () => {
    if (saveStatus === "saving" || saveStatus === "retrying") {
      return (
        <span data-testid="mobile-save-status-saving" className="h-9 w-8 sm:w-auto sm:px-2 inline-flex items-center justify-center gap-1 text-[11px] font-medium text-[var(--studio-amber)] shrink-0" title="Enregistrement en cours">
          <Loader2 className="w-4 h-4 animate-spin" aria-label="Enregistrement" />
          <span className="sr-only sm:not-sr-only">Enregistrement...</span>
        </span>
      );
    }
    if (saveStatus === "unsaved") {
      return (
        <button
          type="button"
          data-testid="mobile-save-status-unsaved"
          onClick={() => { void onSaveDraft?.(); }}
          title="Modifications non enregistrées — appuyer pour sauvegarder"
          aria-label="Modifications non enregistrées"
          className="h-9 w-9 sm:w-auto sm:px-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[var(--studio-amber)] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span className="sr-only sm:not-sr-only">Non enregistré</span>
        </button>
      );
    }
    if (saveStatus === "conflict") {
      return (
        <button
          type="button"
          data-testid="mobile-save-status-conflict"
          onClick={() => {
            const banner = document.querySelector<HTMLElement>('[data-testid="studio-conflict-banner"]');
            banner?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            banner?.querySelector<HTMLButtonElement>("button")?.focus();
          }}
          title="Conflit de version — utilisez la barre d'alerte pour choisir quelle version conserver"
          aria-label="Conflit de version"
          className="h-9 w-9 sm:w-auto sm:px-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[var(--studio-amber)] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="sr-only sm:not-sr-only">Conflit</span>
        </button>
      );
    }
    if (saveStatus === "error" || saveStatus === "offline") {
      return (
        <button
          type="button"
          data-testid="mobile-save-status-error"
          onClick={() => { void onSaveDraft?.(); }}
          title="Erreur de sauvegarde — appuyer pour réessayer"
          aria-label="Erreur sauvegarde"
          className="h-9 w-9 sm:w-auto sm:px-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-[var(--studio-red)] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
        >
          {saveStatus === "offline" ? <WifiOff className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span className="sr-only sm:not-sr-only">{saveStatus === "offline" ? "Hors ligne" : "Erreur"}</span>
        </button>
      );
    }
    return (
      <span
        data-testid="mobile-save-status-saved"
        className="h-9 w-7 inline-flex items-center justify-center text-[var(--studio-green)] shrink-0"
        title={isPublished && versionNumber ? `Sauvegardé · Publié v${versionNumber}` : "Sauvegardé"}
      >
        <Check className="w-4 h-4" aria-label="Sauvegardé" />
      </span>
    );
  };

  const fullPublishLabel = hasActiveSubscription
    ? isPublished
      ? "Mettre à jour"
      : "Publier"
    : "Publier (Abo)";
  const compactPublishLabel = hasActiveSubscription
    ? isPublished
      ? "MàJ"
      : "Publier"
    : "Abo";

  return (
    <div className="md:hidden min-h-[52px] pt-[env(safe-area-inset-top)] bg-[var(--studio-white)] border-b border-[var(--studio-border)] px-2 flex items-center justify-between gap-1 z-20 select-none shrink-0">
      <div className="flex items-center gap-1 min-w-0">
        <button
          type="button"
          onClick={handleBack}
          className="h-9 w-9 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] active:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] flex items-center justify-center shrink-0 cursor-pointer"
          title="Retour au Tableau de Bord"
          aria-label="Retour au Tableau de Bord"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        </button>

        {onOpenMenu && (
          <button
            type="button"
            data-testid="mobile-menu-open-btn"
            onClick={onOpenMenu}
            className="h-9 w-9 sm:w-auto sm:px-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] active:bg-[var(--studio-surface-hover)] text-[var(--studio-black)] font-medium text-[12px] flex items-center justify-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
            aria-label="Ouvrir le menu Studio"
            title="Menu Studio"
          >
            <Menu className="w-4 h-4" />
            <span className="sr-only sm:not-sr-only">Menu</span>
          </button>
        )}

        <div className="flex items-center bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] p-0.5 rounded-lg shrink-0">
          <button
            type="button"
            data-testid="mobile-undo-btn"
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Annuler"
            title="Annuler"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--studio-text)] hover:bg-[var(--studio-surface-elevated)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="mobile-redo-btn"
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Rétablir"
            title="Rétablir"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--studio-text)] hover:bg-[var(--studio-surface-elevated)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {shopName && (
          <span className="text-[12px] font-semibold text-[var(--studio-black)] truncate hidden sm:inline ms-1">
            {shopName}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {renderMobileSaveStatus()}

        {onSaveDraft && (
          <button
            type="button"
            data-testid="mobile-save-btn"
            disabled={saveStatus === "saving" || saveStatus === "retrying"}
            onClick={() => { void onSaveDraft(); }}
            aria-label="Enregistrer"
            title="Enregistrer le brouillon"
            className="h-9 w-9 sm:w-auto sm:px-2.5 rounded-lg border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-semibold text-[var(--studio-black)] flex items-center justify-center gap-1 cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-55"
          >
            <Save className="w-4 h-4 text-[var(--studio-text)]" />
            <span className="sr-only sm:not-sr-only">Enregistrer</span>
          </button>
        )}

        <button
          type="button"
          data-testid="mobile-publish-btn"
          onClick={onPublish}
          aria-label={fullPublishLabel}
          title={fullPublishLabel}
          className={`h-9 px-2.5 sm:px-3 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
            hasActiveSubscription
              ? "bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-white)]"
              : "bg-[#D91E49] hover:bg-[#B8163B] text-white"
          }`}
        >
          {hasActiveSubscription ? <UploadCloud className="w-4 h-4 shrink-0" /> : <Lock className="w-4 h-4 shrink-0" />}
          <span className="sm:hidden">{compactPublishLabel}</span>
          <span className="hidden sm:inline">{fullPublishLabel}</span>
        </button>
      </div>
    </div>
  );
};
