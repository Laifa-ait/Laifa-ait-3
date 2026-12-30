import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  X, Layers, FileText, Palette, Image as ImageIcon, Settings,
  Store, Sparkles, ShoppingBag, ClipboardList, ArrowLeft,
  ListChecks, PanelTop, Check, Compass, ArrowRight, Loader2, AlertCircle,
} from "lucide-react";
import type { SaveStatus } from "../../hooks/useStudioSaveManager";
import { StudioNavMode } from "./studio.types";
import { STUDIO_JOURNEY_STEPS } from "./studioSidebarSteps";
import { useStudioGuidedNavigation } from "../../hooks/useStudioGuidedNavigation";
import { confirmStudioExitIfDirty } from "./MobileStudioHeader";
import { StudioMobileMenuActions } from "./StudioMobileMenuActions";

interface StudioMobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  navMode: StudioNavMode;
  onSelectNavMode: (mode: StudioNavMode) => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  saveStatus?: SaveStatus;
  lastSaveError?: string | null;
  shopName?: string;
  shopSlug?: string;
  sellerId?: string;
  isPublished?: boolean;
  versionNumber?: number;
  onOpenHistory?: () => void;
  onOpenAudit?: () => void;
  onOpenSponsorships?: () => void;
  onExitStudio?: () => void;
}

export const StudioMobileMenu: React.FC<StudioMobileMenuProps> = ({
  isOpen, onClose, navMode, onSelectNavMode, onSaveDraft, saveStatus = "saved",
  lastSaveError, shopName = "Ma Boutique", shopSlug, sellerId, isPublished = false,
  versionNumber, onOpenHistory, onOpenAudit, onOpenSponsorships, onExitStudio,
}) => {
  const navigate = useNavigate();
  const {
    mode, setMode, activeStep, completedSteps, isSavingStep,
    saveStepError, selectStep, handleSaveAndAdvance,
  } = useStudioGuidedNavigation({ onSelectNavMode, onSaveDraft, externalSaveError: lastSaveError });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasPendingEdits = saveStatus === "unsaved" || saveStatus === "saving" || saveStatus === "retrying";
  const handleSelect = (targetMode: StudioNavMode) => { onSelectNavMode(targetMode); onClose(); };

  const handleViewStore = async () => {
    const targetIdentifier = shopSlug || sellerId;
    if (!targetIdentifier) return;
    if (saveStatus === "conflict") {
      toast.error("Résolvez le conflit de version avant d'ouvrir la boutique.");
      return;
    }
    if ((saveStatus === "unsaved" || saveStatus === "error") && onSaveDraft) {
      const saved = await onSaveDraft();
      if (saved === false) {
        toast.error("Impossible d'enregistrer le brouillon avant l'aperçu boutique.");
        return;
      }
    }
    onClose();
    navigate(`/store/${targetIdentifier}?preview=draft`);
  };

  const handleExit = () => {
    if (!confirmStudioExitIfDirty(saveStatus)) return;
    onClose();
    if (onExitStudio) onExitStudio();
    else navigate("/dashboard/seller");
  };

  const navClass = (targetMode: StudioNavMode) =>
    `w-full min-h-[40px] px-3 rounded-lg text-[13px] font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
      navMode === targetMode
        ? "bg-[var(--studio-primary)] text-[var(--studio-white)]"
        : "text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)]"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex bg-black/55 backdrop-blur-xs md:hidden">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-menu-title"
        data-testid="studio-mobile-menu"
        className="w-[296px] max-w-[85vw] bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] h-full flex flex-col border-e border-[var(--studio-border-strong)] shadow-[var(--studio-shadow-float)]"
      >
        <div className="p-4 pt-[max(1rem,env(safe-area-inset-top))] border-b border-[var(--studio-border)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span id="mobile-menu-title" className="block text-[14px] font-semibold text-[var(--studio-black)] truncate">
              {shopName}
            </span>
            <span className="block text-[11px] text-[var(--studio-muted)] tabular-nums">
              {isPublished && versionNumber ? `Publié v${versionNumber}${hasPendingEdits ? " · Modifié" : ""}` : "Brouillon"}
              {" · "}
              {mode === "guided" ? `Guidé ${activeStep}/4` : "Accès Libre"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button" data-testid="mobile-experience-mode-toggle"
              onClick={() => setMode(mode === "guided" ? "expert" : "guided")}
              className="min-h-[34px] px-2.5 rounded-md border border-[var(--studio-border-strong)] text-[11px] font-medium text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{mode === "guided" ? "Libre" : "Guidé"}</span>
            </button>
            <button
              type="button" onClick={onClose} aria-label="Fermer le menu"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <button type="button" onClick={() => handleSelect("launchpad")} className={navClass("launchpad")}>
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>Check-list de lancement</span>
          </button>

          {mode === "guided" ? (
            <div className="space-y-2" data-testid="mobile-guided-menu-steps">
              {STUDIO_JOURNEY_STEPS.map((st) => {
                const isCurrent = activeStep === st.step;
                const isDone = completedSteps.includes(st.step);
                return (
                  <div key={st.step} className={`rounded-lg border ${isCurrent ? "border-[var(--studio-primary)] bg-[var(--studio-surface-subtle)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)]"}`}>
                    <button type="button" onClick={() => { selectStep(st.step); onClose(); }} className="w-full px-3 py-2.5 flex items-center gap-2.5 text-start cursor-pointer hover:bg-[var(--studio-surface-hover)]">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[11px] font-semibold ${isCurrent ? "bg-[var(--studio-primary)] text-[var(--studio-white)]" : isDone ? "bg-emerald-500/15 text-[var(--studio-green)] border border-emerald-500/35" : "bg-[var(--studio-surface-subtle)] text-[var(--studio-muted)]"}`}>
                        {isDone && !isCurrent ? <Check className="w-3.5 h-3.5" /> : st.step}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[12.5px] font-semibold text-[var(--studio-black)] truncate">{st.title}</span>
                        <span className="block text-[11px] text-[var(--studio-muted)] truncate">{st.subtitle}</span>
                      </div>
                    </button>
                    {isCurrent && (
                      <div className="px-3 pb-3 space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {st.subLinks.map((sub) => (
                            <button key={sub.id} type="button" onClick={() => handleSelect(sub.id)} className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-medium cursor-pointer ${navMode === sub.id ? "bg-[var(--studio-primary)] text-[var(--studio-white)]" : "bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-text)]"}`}>
                              {sub.label}
                            </button>
                          ))}
                        </div>
                        {saveStepError && (
                          <div role="alert" className="p-2 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] text-[var(--studio-red)] flex items-start gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>{saveStepError}</span>
                          </div>
                        )}
                        <button type="button" disabled={isSavingStep} onClick={() => void handleSaveAndAdvance()} className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--studio-primary)] text-[var(--studio-white)] text-[12px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer">
                          {isSavingStep ? (<><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Enregistrement...</span></>) : activeStep < 4 ? (<><span>Enregistrer &amp; Étape {activeStep + 1}</span><ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" /></>) : (<><Check className="w-3.5 h-3.5" /><span>Enregistrer cette étape</span></>)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1">
                <span className="block text-[11px] font-medium text-[var(--studio-muted)] px-3 pb-1">Apparence &amp; Structure</span>
                <button type="button" onClick={() => handleSelect("sections")} className={navClass("sections")}><Layers className="w-4 h-4 shrink-0" /><span>Sections de la page</span></button>
                <button type="button" onClick={() => handleSelect("theme")} className={navClass("theme")}><Palette className="w-4 h-4 shrink-0" /><span>Thème &amp; Couleurs</span></button>
                <button type="button" onClick={() => handleSelect("atelier")} className={navClass("atelier")}><Sparkles className="w-4 h-4 shrink-0" /><span>Studio &amp; Finitions</span></button>
                <button type="button" onClick={() => handleSelect("header")} className={navClass("header")}><PanelTop className="w-4 h-4 shrink-0" /><span>En-tête &amp; Menu</span></button>
                <button type="button" onClick={() => handleSelect("identity")} className={navClass("identity")}><Store className="w-4 h-4 shrink-0" /><span>Identité boutique</span></button>
                <button type="button" onClick={() => handleSelect("pages")} className={navClass("pages")}><FileText className="w-4 h-4 shrink-0" /><span>Pages &amp; Navigation</span></button>
              </div>
              <div className="space-y-1">
                <span className="block text-[11px] font-medium text-[var(--studio-muted)] px-3 pb-1">Commerce &amp; Fichiers</span>
                <button type="button" onClick={() => handleSelect("catalog")} className={navClass("catalog")}><ShoppingBag className="w-4 h-4 shrink-0" /><span>Catalogue produits</span></button>
                <button type="button" onClick={() => handleSelect("orders")} className={navClass("orders")}><ClipboardList className="w-4 h-4 shrink-0" /><span>Commandes &amp; Suivi</span></button>
                <button type="button" onClick={() => handleSelect("media")} className={navClass("media")}><ImageIcon className="w-4 h-4 shrink-0" /><span>Médiathèque</span></button>
                <button type="button" onClick={() => handleSelect("settings")} className={navClass("settings")}><Settings className="w-4 h-4 shrink-0" /><span>Livraison, Pixels &amp; SEO</span></button>
              </div>
            </div>
          )}

          <StudioMobileMenuActions
            canViewStore={Boolean(shopSlug || sellerId)}
            onViewStore={() => { void handleViewStore(); }}
            onOpenHistory={onOpenHistory}
            onOpenAudit={onOpenAudit}
            onOpenSponsorships={onOpenSponsorships}
            onClose={onClose}
          />
        </div>

        <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--studio-border)]">
          <button
            type="button" data-testid="mobile-menu-exit-btn" onClick={handleExit}
            className="w-full min-h-[40px] px-3 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border-strong)] text-[var(--studio-black)] font-medium text-[13px] flex items-center justify-center gap-2 hover:bg-[var(--studio-surface-hover)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>Retour au Tableau de Bord</span>
          </button>
        </div>
      </div>

      <button type="button" aria-label="Fermer le menu Studio" className="flex-1 h-full cursor-pointer" onClick={onClose} />
    </div>
  );
};
