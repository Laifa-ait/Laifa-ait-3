import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Calendar, MapPin, MessageSquare, CheckCircle2, Send } from "lucide-react";
import { ArtisanQuoteRequest } from "../../../types/artisan";
import { QuoteOrderTimeline } from "../quotes/QuoteOrderTimeline";
import { ARTISAN_UI } from "../design/artisanTheme";
import { formatArtisanAmount, getArtisanCurrency } from "../../../utils/artisanI18n";

const QUOTE_STATUS_KEYS: Record<ArtisanQuoteRequest["status"], string> = {
  pending: "oa.quotes.status_pending",
  responded: "oa.dash.qtab_responded",
  accepted: "oa.quotes.status_accepted_progress",
  completed: "oa.quotes.status_completed",
  declined: "oa.quotes.status_declined",
  cancelled: "oa.quotes.status_cancelled",
};

interface ArtisanDashboardQuoteCardProps {
  quote: ArtisanQuoteRequest;
  busy: boolean;
  onStatusChange: (
    quoteId: string,
    status: ArtisanQuoteRequest["status"],
    extra?: { estimatedPrice?: number; artisanNotes?: string; proposedDelay?: string }
  ) => Promise<void>;
  onOpenChat: (quote: ArtisanQuoteRequest) => Promise<void>;
}

export const ArtisanDashboardQuoteCard: React.FC<ArtisanDashboardQuoteCardProps> = ({
  quote: q,
  busy,
  onStatusChange,
  onOpenChat,
}) => {
  const { t, i18n } = useTranslation();
  const currency = getArtisanCurrency(i18n.language);
  const [isReplying, setIsReplying] = useState(false);
  const [proposedPrice, setProposedPrice] = useState<string>(
    q.proposedPriceDzd ? String(q.proposedPriceDzd) : ""
  );
  const [proposedDelay, setProposedDelay] = useState<string>(
    q.proposedDelay || t("oa.dash.quote_delay_default")
  );
  const [artisanNote, setArtisanNote] = useState<string>(q.artisanResponse || "");

  const handleOpenEditor = () => {
    setProposedPrice(q.proposedPriceDzd ? String(q.proposedPriceDzd) : "");
    setProposedDelay(q.proposedDelay || t("oa.dash.quote_delay_default"));
    setArtisanNote(q.artisanResponse || "");
    setIsReplying(true);
  };

  const handleSendQuote = async () => {
    await onStatusChange(q.id, "responded", {
      estimatedPrice: proposedPrice ? Number(proposedPrice) : undefined,
      artisanNotes: artisanNote,
      proposedDelay,
    });
    setIsReplying(false);
  };

  return (
    <div className="p-5 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[var(--oa-border)] pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-[var(--oa-ink)]">
              {q.offerTitle || q.title}
            </span>
            {q.urgency === "urgent" && (
              <span className="text-[11px] font-semibold text-rose-700">
                · {t("oa.quotes.urgent_badge")}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--oa-ink-muted)] flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[var(--oa-ink-secondary)]">{q.clientName}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[var(--oa-accent)]" />
              {q.commune}, {q.wilaya}
            </span>
            {q.preferredDate && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[var(--oa-ink-muted)]" />
                {q.preferredDate}
              </span>
            )}
          </p>
        </div>
        <span className="text-xs font-semibold text-[var(--oa-accent)] shrink-0">
          {QUOTE_STATUS_KEYS[q.status] ? t(QUOTE_STATUS_KEYS[q.status]) : q.status}
        </span>
      </div>

      <QuoteOrderTimeline status={q.status} declineReason={q.declineReason} />

      <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed bg-[var(--oa-canvas)] p-3.5 rounded-lg border border-[var(--oa-border)] whitespace-pre-line">
        {q.description}
      </p>

      {q.proposedPriceDzd && (
        <div className="p-3.5 rounded-lg bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/20 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[var(--oa-accent)] tabular-nums">
            {t("oa.dash.quote_sent_price", {
              amount: formatArtisanAmount(q.proposedPriceDzd, i18n.language),
            })}
          </span>
          {q.proposedDelay && (
            <span className="text-[var(--oa-ink-secondary)]">{q.proposedDelay}</span>
          )}
        </div>
      )}

      {isReplying && (
        <div className="p-4 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] space-y-3">
          <p className="text-xs font-semibold text-[var(--oa-ink)]">
            {t("oa.dash.quote_estimate_title")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="number"
              min={100}
              placeholder={t("oa.dash.quote_price_ph", { currency })}
              value={proposedPrice}
              onChange={(e) => setProposedPrice(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] tabular-nums focus:outline-none focus:border-[var(--oa-accent)]"
            />
            <input
              type="text"
              placeholder={t("oa.dash.quote_delay_ph")}
              value={proposedDelay}
              onChange={(e) => setProposedDelay(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
            />
          </div>
          <textarea
            rows={2}
            placeholder={t("oa.dash.quote_notes_ph")}
            value={artisanNote}
            onChange={(e) => setArtisanNote(e.target.value)}
            className="w-full p-2.5 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsReplying(false)}
              className={`${ARTISAN_UI.secondaryBtn} h-8 px-3 text-xs`}
            >
              {t("oa.quotes.cancel_request")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSendQuote}
              className={`${ARTISAN_UI.primaryBtn} h-8 px-4 text-xs`}
            >
              <Send className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t("oa.dash.send_proposal")}</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--oa-border)]">
        <button
          type="button"
          disabled={busy}
          onClick={() => onOpenChat(q)}
          className={`${ARTISAN_UI.secondaryBtn} h-9 px-3.5 text-xs`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{t("oa.dash.tab_messages")}</span>
        </button>
        {(q.status === "pending" || q.status === "responded") && !isReplying && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatusChange(q.id, "declined")}
              className="h-9 px-3.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-rose-50 text-[var(--oa-ink-secondary)] hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              {t("oa.quotes.decline")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleOpenEditor}
              className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
            >
              {q.status === "responded" ? t("oa.dash.edit_quote") : t("oa.dash.propose_price")}
            </button>
          </>
        )}
        {q.status === "accepted" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatusChange(q.id, "completed")}
            className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t("oa.dash.mark_completed")}</span>
          </button>
        )}
      </div>
    </div>
  );
};
