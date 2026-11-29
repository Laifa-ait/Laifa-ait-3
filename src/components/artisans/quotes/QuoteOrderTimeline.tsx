import React from "react";
import { useTranslation } from "react-i18next";
import { Check, XCircle } from "lucide-react";
import { ArtisanQuoteRequest } from "../../../types/artisan";

interface QuoteOrderTimelineProps {
  status: ArtisanQuoteRequest["status"];
  declineReason?: string;
}

const STEPS = [
  { key: "pending", labelKey: "oa.quotes.timeline_step_req" },
  { key: "responded", labelKey: "oa.quotes.status_quoted" },
  { key: "accepted", labelKey: "oa.quotes.status_accepted" },
  { key: "completed", labelKey: "oa.quotes.status_completed" },
] as const;

const STEP_INDEX: Record<ArtisanQuoteRequest["status"], number> = {
  pending: 0,
  responded: 1,
  accepted: 2,
  completed: 3,
  declined: -1,
  cancelled: -1,
};

export const QuoteOrderTimeline: React.FC<QuoteOrderTimelineProps> = ({
  status,
  declineReason,
}) => {
  const { t } = useTranslation();

  if (status === "declined" || status === "cancelled") {
    return (
      <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50/70 border border-rose-200/80 text-xs text-rose-700">
        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">
            {status === "cancelled"
              ? t("oa.quotes.timeline_cancelled")
              : t("oa.quotes.timeline_declined")}
          </span>
          {declineReason && <p className="text-[11px] text-rose-600 mt-0.5">{declineReason}</p>}
        </div>
      </div>
    );
  }

  const activeIdx = STEP_INDEX[status] ?? 0;

  return (
    <div className="grid grid-cols-4 gap-1.5 pt-1" aria-label={t("oa.quotes.timeline_aria")}>
      {STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        const isCurrent = idx === activeIdx;
        return (
          <div key={step.key} className="space-y-1.5">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                done ? "bg-[var(--oa-accent)]" : "bg-[var(--oa-surface-subtle)]"
              }`}
            />
            <div className="flex items-center gap-1">
              {done && <Check className="w-3 h-3 text-[var(--oa-accent)] shrink-0" />}
              <span
                className={`text-[10px] sm:text-[11px] truncate ${
                  isCurrent
                    ? "font-bold text-[var(--oa-ink)]"
                    : done
                    ? "font-medium text-[var(--oa-ink-secondary)]"
                    : "text-[var(--oa-ink-muted)]"
                }`}
              >
                {t(step.labelKey)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
