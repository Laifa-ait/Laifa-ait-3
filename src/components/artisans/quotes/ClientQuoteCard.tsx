import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
  Clock, CheckCircle2, XCircle, Calendar, MapPin, MessageSquare, ExternalLink, Star,
} from "lucide-react";
import { ArtisanQuoteRequest } from "../../../types/artisan";
import { updateArtisanQuoteStatus } from "../../../services/artisan.api";
import { messagingApi } from "../../../services/messagingApi";
import { buildOfferQuoteInitialMessage } from "../../../utils/artisanQuoteMessage";
import { invalidateArtisanSessionSummary } from "../../../hooks/useArtisanSessionSummary";
import { QuoteOrderTimeline } from "./QuoteOrderTimeline";
import { ClientQuoteReviewForm } from "./ClientQuoteReviewForm";
import { ARTISAN_UI } from "../design/artisanTheme";
import {
  formatArtisanAmount, formatArtisanDate, localizeArtisanError, localizeTradeName,
} from "../../../utils/artisanI18n";

interface ClientQuoteCardProps {
  quote: ArtisanQuoteRequest;
  onUpdated?: () => Promise<void>;
}

const STATUS_META: Record<
  ArtisanQuoteRequest["status"],
  { labelKey: string; cls: string; Icon: React.FC<{ className?: string }> }
> = {
  pending: { labelKey: "oa.quotes.status_waiting", cls: "text-[var(--oa-gold)]", Icon: Clock },
  responded: { labelKey: "oa.quotes.status_quoted", cls: "text-[var(--oa-accent)]", Icon: MessageSquare },
  accepted: { labelKey: "oa.quotes.status_accepted_progress", cls: "text-[var(--oa-accent)]", Icon: CheckCircle2 },
  completed: { labelKey: "oa.quotes.status_work_done", cls: "text-[var(--oa-ink)]", Icon: CheckCircle2 },
  declined: { labelKey: "oa.quotes.status_declined", cls: "text-rose-700", Icon: XCircle },
  cancelled: { labelKey: "oa.quotes.status_cancelled", cls: "text-[var(--oa-ink-muted)]", Icon: XCircle },
};

export const ClientQuoteCard: React.FC<ClientQuoteCardProps> = ({ quote, onUpdated }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [openingChat, setOpeningChat] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const handleOpenChat = async () => {
    if (quote.conversationId) {
      navigate(`/artisans/messages?conversationId=${encodeURIComponent(quote.conversationId)}`);
      return;
    }
    setOpeningChat(true);
    try {
      const res = await messagingApi.initiateConversation({
        type: "BRICOLAGE_QUOTE",
        recipientId: quote.artisanUserId || quote.artisanId,
        context: { quoteRequestId: quote.id },
        initialMessage: buildOfferQuoteInitialMessage({
          offerTitle: quote.offerTitle || quote.serviceTitle || quote.title,
          description: quote.description,
          wilaya: quote.wilaya,
          commune: quote.commune,
          urgency: quote.urgency,
          preferredDate: quote.preferredDate,
          estimatedBudget: quote.estimatedBudget,
          language: i18n.language,
        }),
      });
      const convPayload = res?.data as unknown as { conversation?: { id?: string }; id?: string };
      const convId = convPayload?.conversation?.id || convPayload?.id;
      navigate(convId ? `/artisans/messages?conversationId=${encodeURIComponent(convId)}` : "/artisans/messages");
    } catch {
      navigate("/artisans/messages");
    } finally {
      setOpeningChat(false);
    }
  };

  const runStatusUpdate = async (nextStatus: ArtisanQuoteRequest["status"], successKey: string) => {
    setBusyAction(nextStatus);
    try {
      const res = await updateArtisanQuoteStatus(quote.id, nextStatus);
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.quotes.update_err"));
        return;
      }
      toast.success(t(successKey));
      invalidateArtisanSessionSummary();
      if (onUpdated) await onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? localizeArtisanError(err.message, i18n.language) : t("oa.quotes.update_err"));
    } finally {
      setBusyAction(null);
    }
  };

  const statusMeta = STATUS_META[quote.status] || STATUS_META.pending;
  const StatusIcon = statusMeta.Icon;
  const formattedDate = formatArtisanDate(quote.createdAt, i18n.language);
  const tradeLabel = quote.tradeName
    ? localizeTradeName(quote.tradeId, quote.tradeName, i18n.language)
    : t("oa.quotes.trade_default");

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[var(--oa-border)] pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-semibold text-[var(--oa-ink)]">
              {quote.offerTitle || quote.serviceTitle || quote.title || t("oa.quotes.default_title")}
            </h3>
            {quote.urgency === "urgent" && (
              <span className="text-[11px] font-semibold text-rose-700">· {t("oa.quotes.urgent_badge")}</span>
            )}
          </div>
          <p className="text-xs text-[var(--oa-ink-muted)] tabular-nums">
            {t("oa.quotes.ref_sent", { ref: quote.id.slice(0, 8), date: formattedDate })}
          </p>
        </div>

        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusMeta.cls}`}>
          <StatusIcon className="w-3.5 h-3.5" />
          <span>{t(statusMeta.labelKey)}</span>
        </span>
      </div>

      <QuoteOrderTimeline status={quote.status} declineReason={quote.declineReason} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-1">
          <span className="text-[11px] font-medium text-[var(--oa-ink-muted)]">{t("oa.quotes.artisan_label")}</span>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[var(--oa-ink)]">{quote.artisanName || t("oa.quotes.artisan_default")}</span>
            <button
              type="button"
              onClick={() => navigate(quote.offerId ? `/artisans/offres/${quote.offerId}` : `/artisans/profile/${quote.artisanId}`)}
              className="text-[var(--oa-accent)] hover:text-[var(--oa-accent-hover)] inline-flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>{quote.offerId ? t("oa.quotes.view_offer") : t("oa.quotes.view_profile")}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          <p className="text-[var(--oa-ink-muted)] text-[11px]">{tradeLabel}</p>
        </div>

        <div className="p-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-1">
          <span className="text-[11px] font-medium text-[var(--oa-ink-muted)]">{t("oa.quotes.place_date")}</span>
          <p className="font-semibold text-[var(--oa-ink)] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
            <span>{quote.commune}, {quote.wilaya}</span>
          </p>
          {quote.preferredDate && (
            <p className="text-[var(--oa-ink-muted)] text-[11px] flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3 h-3 text-[var(--oa-ink-muted)] shrink-0" />
              <span>{t("oa.quotes.preferred_label")} {quote.preferredDate}</span>
            </p>
          )}
        </div>
      </div>

      <p className="text-xs text-[var(--oa-ink-secondary)] bg-[var(--oa-canvas)] p-3.5 rounded-lg border border-[var(--oa-border)] leading-relaxed whitespace-pre-line">
        {quote.description}
      </p>

      {(quote.proposedPriceDzd || quote.artisanResponse || quote.proposedDelay) && (
        <div className="p-4 rounded-lg bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/20 text-xs space-y-1.5">
          <p className="font-semibold text-[var(--oa-accent)]">{t("oa.quotes.proposal_title")}</p>
          {quote.proposedPriceDzd && (
            <p className="font-display text-lg font-semibold text-[var(--oa-ink)] tabular-nums">
              {formatArtisanAmount(quote.proposedPriceDzd, i18n.language)}
            </p>
          )}
          {quote.proposedDelay && (
            <p className="text-[var(--oa-ink-secondary)]">
              {t("oa.quotes.delay_announced")} {quote.proposedDelay}
            </p>
          )}
          {quote.artisanResponse && <p className="text-[var(--oa-ink-secondary)] leading-relaxed">{quote.artisanResponse}</p>}
        </div>
      )}

      {showReviewForm && (
        <ClientQuoteReviewForm
          artisanId={quote.artisanId}
          serviceTitle={quote.offerTitle || quote.serviceTitle || quote.title}
          wilaya={quote.wilaya}
          onCancel={() => setShowReviewForm(false)}
          onSubmitted={() => { setShowReviewForm(false); setReviewSubmitted(true); }}
        />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--oa-border)]">
        {quote.status === "pending" && (
          <button type="button" disabled={busyAction !== null} onClick={() => runStatusUpdate("cancelled", "oa.quotes.toast_cancelled")} className="h-9 px-3.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-rose-50 text-[var(--oa-ink-secondary)] hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer">
            {busyAction === "cancelled" ? t("oa.quotes.cancelling") : t("oa.quotes.cancel_request")}
          </button>
        )}

        {quote.status === "responded" && (
          <>
            <button type="button" disabled={busyAction !== null} onClick={() => runStatusUpdate("declined", "oa.quotes.toast_declined")} className="h-9 px-3.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-rose-50 text-[var(--oa-ink-secondary)] hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer">
              {busyAction === "declined" ? t("oa.quotes.sending") : t("oa.quotes.decline")}
            </button>
            <button type="button" disabled={busyAction !== null} onClick={() => runStatusUpdate("accepted", "oa.quotes.toast_accepted")} className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{busyAction === "accepted" ? t("oa.quotes.validating") : t("oa.quotes.accept_quote")}</span>
            </button>
          </>
        )}

        {quote.status === "accepted" && (
          <button type="button" disabled={busyAction !== null} onClick={() => runStatusUpdate("completed", "oa.quotes.toast_completed")} className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{busyAction === "completed" ? t("oa.quotes.validating") : t("oa.quotes.confirm_done")}</span>
          </button>
        )}

        {quote.status === "completed" && !reviewSubmitted && !showReviewForm && (
          <button type="button" onClick={() => setShowReviewForm(true)} className={`${ARTISAN_UI.secondaryBtn} h-9 px-4 text-xs`}>
            <Star className="w-3.5 h-3.5 text-[var(--oa-gold)] fill-[var(--oa-gold)]" />
            <span>{t("oa.quotes.leave_review")}</span>
          </button>
        )}

        <button type="button" disabled={openingChat} onClick={handleOpenChat} className={`${ARTISAN_UI.secondaryBtn} h-9 px-4 text-xs`}>
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{openingChat ? t("oa.quotes.opening_chat") : t("oa.quotes.messaging_btn")}</span>
        </button>
      </div>
    </div>
  );
};
