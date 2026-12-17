import React from 'react';
import { Check } from 'lucide-react';

export interface StepItem {
  id: number;
  title: string;
  short: string;
}

interface EditorStepperProps {
  steps: StepItem[];
  currentStep: number;
  onStepClick: (stepId: number) => void;
}

export const EditorStepper: React.FC<EditorStepperProps> = ({
  steps,
  currentStep,
  onStepClick,
}) => {
  return (
    <div className="olma-soft-card rounded-[22px] p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {steps.map((step) => {
          const isPassed = step.id < currentStep;
          const isCurrent = step.id === currentStep;

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onStepClick(step.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                isCurrent
                  ? 'bg-[#0D2B5B] text-white shadow-xs'
                  : isPassed
                  ? 'bg-[#E7F0FD] text-[#1565F6] hover:bg-[#DCE9FC]'
                  : 'bg-transparent text-[#52637A] hover:bg-[#EDF2FA]'
              }`}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  isCurrent
                    ? 'bg-[#1565F6] text-white'
                    : isPassed
                    ? 'bg-[#1565F6] text-white'
                    : 'bg-[#EDF2FA] text-[#52637A]'
                }`}
              >
                {isPassed ? <Check className="w-3 h-3 stroke-[3]" /> : step.id}
              </span>
              <span className="hidden sm:inline">{step.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

