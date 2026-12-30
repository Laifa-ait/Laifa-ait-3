import React from "react";
import { Plus, Trash2, HelpCircle } from "lucide-react";

interface FaqListStepPanelProps {
  items: Array<Record<string, unknown>>;
  selectedSubElement: string | null;
  inputClass: string;
  onAdd: () => void;
  onUpdate: (index: number, patch: { question?: string; answer?: string }) => void;
  onDelete: (index: number) => void;
}

export const FaqListStepPanel: React.FC<FaqListStepPanelProps> = ({
  items,
  selectedSubElement,
  inputClass,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  return (
    <div className="space-y-3 bg-[var(--studio-background)] p-3 rounded-xl border border-[var(--studio-border)]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-[var(--studio-black)] flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-[var(--studio-primary)]" />
          <span>Questions / Réponses ({items.length}/24)</span>
        </h3>
        <button
          type="button"
          disabled={items.length >= 24}
          onClick={onAdd}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-white)] text-[11px] font-bold cursor-pointer disabled:opacity-40 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Ajouter</span>
        </button>
      </div>

      {items.map((item, index) => {
        const isHighlighted = selectedSubElement === `faq-${index}`;
        return (
          <div
            key={index}
            className={`space-y-2 rounded-xl border p-3 transition-all ${
              isHighlighted
                ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] ring-2 ring-[var(--studio-focus)]/25"
                : "border-[var(--studio-border)] bg-[var(--studio-white)]"
            }`}
          >
            <div className="flex gap-2">
              <input
                aria-label={`Question ${index + 1}`}
                value={String(item.question || "")}
                onChange={(e) => onUpdate(index, { question: e.target.value })}
                placeholder="Question"
                className={inputClass}
              />
              <button
                type="button"
                aria-label={`Supprimer la question ${index + 1}`}
                onClick={() => onDelete(index)}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-[var(--studio-red-ink,#be123c)]/30 px-2 text-[var(--studio-red-ink,#be123c)] hover:bg-[var(--studio-hover)] cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={2}
              aria-label={`Réponse ${index + 1}`}
              value={String(item.answer || "")}
              onChange={(e) => onUpdate(index, { answer: e.target.value })}
              placeholder="Réponse"
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text)] p-2.5 text-xs focus:border-[var(--studio-focus)] focus:outline-none"
            />
          </div>
        );
      })}
    </div>
  );
};
