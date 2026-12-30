import React, { useState } from "react";
import { AlertCircle, ArrowRight, Check, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { StudioNavMode } from "./studio.types";
import { STUDIO_JOURNEY_STEPS } from "./studioSidebarSteps";
import { useStudioGuidedNavigation } from "../../hooks/useStudioGuidedNavigation";

interface MobileGuidedJourneyBarProps {
  navMode: StudioNavMode;
  onSelectNavMode: (mode: StudioNavMode) => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  lastSaveError?: string | null;
}

export const MobileGuidedJourneyBar: React.FC<MobileGuidedJourneyBarProps> = ({
  navMode,
  onSelectNavMode,
  onSaveDraft,
  lastSaveError,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const {
    mode,
    setMode,
    activeStep,
    completedSteps,
    isSavingStep,
    saveStepError,
    selectStep,
    handleSaveAndAdvance,
  } = useStudioGuidedNavigation({ onSelectNavMode, onSaveDraft, externalSaveError: lastSaveError });

  if (mode !== "guided") {
    return null;
  }

  const currentMeta = STUDIO_JOURNEY_STEPS.find((s) => s.step === activeStep) || STUDIO_JOURNEY_STEPS[0];

  return (
    <section
      data-testid="mobile-guided-journey-bar"
      aria-label="Parcours guidé mobile"
      className="md:hidden bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-border)] px-3 py-2 space-y-2 select-none"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {STUDIO_JOURNEY_STEPS.map((st) => {
            const isCurrent = st.step === activeStep;
            const isDone = completedSteps.includes(st.step);
            return (
              <button
                key={st.step}
                type="button"
                data-testid={`mobile-journey-step-${st.step}`}
                onClick={() => {
                  setIsCollapsed(false);
                  selectStep(st.step);
                }}
                title={st.title}
                aria-label={`Étape ${st.step} : ${st.title}`}
                className={`min-h-[34px] min-w-[34px] px-2.5 rounded-full text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors shrink-0 cursor-pointer ${
                  isCurrent
                    ? "bg-[var(--studio-primary)] text-[var(--studio-white)]"
                    : isDone
                    ? "bg-emerald-500/15 border border-emerald-500/35 text-[var(--studio-green)]"
                    : "bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-text)]"
                }`}
              >
                {isDone && !isCurrent ? <Check className="w-3.5 h-3.5" /> : null}
                <span>{st.step}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="mobile-bar-mode-toggle"
            onClick={() => setMode("expert")}
            className="min-h-[32px] px-2 text-[11px] font-medium text-[var(--studio-muted)] hover:text-[var(--studio-black)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Accès Libre
          </button>
          <button
            type="button"
            data-testid="mobile-guided-collapse-btn"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? "Afficher les détails de l'étape" : "Réduire le bandeau guidé"}
            className="w-8 h-8 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] flex items-center justify-center cursor-pointer"
          >
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[11.5px] font-semibold text-[var(--studio-black)] truncate">
                Étape {activeStep}/4 · {currentMeta.title}
              </span>
              <div className="flex items-center gap-1.5 mt-1.5 overflow-x-auto no-scrollbar">
                {currentMeta.subLinks.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectNavMode(sub.id)}
                    className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      navMode === sub.id
                        ? "bg-[var(--studio-primary)] text-[var(--studio-white)]"
                        : "bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-text)]"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={isSavingStep}
              data-testid="mobile-save-and-advance-btn"
              onClick={() => void handleSaveAndAdvance()}
              className="min-h-[36px] px-3 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-60 text-[var(--studio-white)] text-[11.5px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
            >
              {isSavingStep ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : activeStep < 4 ? (
                <>
                  <span>Étape {activeStep + 1}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Enregistrer</span>
                </>
              )}
            </button>
          </div>

          {saveStepError && (
            <div
              role="alert"
              data-testid="mobile-step-save-error"
              className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] font-medium text-[var(--studio-red)] flex items-start gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{saveStepError}</span>
            </div>
          )}
        </>
      )}
    </section>
  );
};
