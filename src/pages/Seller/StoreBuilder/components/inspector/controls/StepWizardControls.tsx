import React from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";

export interface StepDefinition {
  id: number;
  shortLabel: string;
  title: string;
  subtitle?: string;
}

interface StepWizardBarProps {
  steps: StepDefinition[];
  activeStep: number;
  unlockedStep: number;
  completedSteps: number[];
  isExpert?: boolean;
  testIdPrefix: string;
  onSelectStep: (stepId: number) => void;
}

export const StepWizardBar: React.FC<StepWizardBarProps> = ({
  steps,
  activeStep,
  completedSteps,
  testIdPrefix,
  onSelectStep,
}) => {
  const currentMeta = steps.find((s) => s.id === activeStep) || steps[0];

  return (
    <div className="space-y-2 select-none" data-testid={`${testIdPrefix}-bar`}>
      <div role="tablist" aria-label="Étapes de configuration" className="flex items-center gap-1 border-b border-[var(--studio-border)] pb-2 overflow-x-auto no-scrollbar">
        {steps.map((st) => {
          const isActive = st.id === activeStep;
          const isCompleted = completedSteps.includes(st.id);

          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`${testIdPrefix}-tab-${st.id}`}
              title={st.title}
              onClick={() => onSelectStep(st.id)}
              className={`flex-1 min-w-0 min-h-[34px] px-2 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)]"
                  : isCompleted
                  ? "bg-[var(--studio-highlight-soft)] text-[var(--studio-green-ink,#047857)] hover:opacity-90"
                  : "bg-[var(--studio-surface-muted)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-hover)]"
              }`}
            >
              {isCompleted && !isActive ? (
                <Check className="w-3 h-3 text-[var(--studio-green-ink,#047857)] shrink-0" />
              ) : null}
              <span className="truncate">{st.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {currentMeta && (
        <div className="px-0.5">
          <span className="block text-[12px] font-semibold text-[var(--studio-text)] truncate tabular-nums">
            {currentMeta.title}
          </span>
          {currentMeta.subtitle && (
            <span className="block text-[11px] text-[var(--studio-text-muted)] leading-snug mt-0.5">
              {currentMeta.subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

interface StepWizardFooterProps {
  activeStep: number;
  totalSteps: number;
  justSavedStep?: number | null;
  isSavingStep?: boolean;
  saveStepError?: string | null;
  saveTestId?: string;
  onPrev: () => void;
  onSaveAndNext: () => void;
}

export const StepWizardFooter: React.FC<StepWizardFooterProps> = ({
  activeStep,
  totalSteps,
  justSavedStep,
  isSavingStep = false,
  saveStepError = null,
  saveTestId = "step-save-and-continue-btn",
  onPrev,
  onSaveAndNext,
}) => {
  const isFinalStep = activeStep >= totalSteps;

  return (
    <div className="pt-3 mt-3 border-t border-[var(--studio-border)] space-y-2 select-none">
      {saveStepError && (
        <div
          role="alert"
          data-testid="step-save-error"
          className="p-2 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-red-ink,#be123c)]/40 text-[11.5px] font-medium text-[var(--studio-red-ink,#be123c)] flex items-start gap-1.5"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{saveStepError}</span>
        </div>
      )}

      {justSavedStep !== null && justSavedStep !== undefined && !saveStepError && (
        <div
          role="status"
          data-testid="step-saved-confirmation"
          className="text-[11.5px] font-medium text-[var(--studio-green-ink,#047857)] flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>
            {justSavedStep >= totalSteps
              ? `Étape ${justSavedStep} enregistrée.`
              : `Étape ${justSavedStep} enregistrée — étape suivante ouverte.`}
          </span>
        </div>
      )}

      <div className="flex items-center gap-2">
        {activeStep > 1 && (
          <button
            type="button"
            disabled={isSavingStep}
            data-testid="step-prev-btn"
            onClick={onPrev}
            className="min-h-[36px] px-3 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-hover)] disabled:opacity-50 text-[var(--studio-text)] text-[12px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>Précédent</span>
          </button>
        )}

        <button
          type="button"
          disabled={isSavingStep}
          data-testid={saveTestId}
          onClick={onSaveAndNext}
          className="flex-1 min-h-[36px] px-3 rounded-lg bg-[var(--studio-primary)] hover:opacity-90 disabled:opacity-60 text-[var(--studio-on-primary,#FFFFFF)] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap"
        >
          {isSavingStep ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Enregistrement...</span>
            </>
          ) : isFinalStep ? (
            <>
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Enregistrer l&apos;étape finale</span>
            </>
          ) : (
            <>
              <span className="truncate">Enregistrer &amp; Étape suivante</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

