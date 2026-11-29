import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { FileText } from "lucide-react";
import { ArtisanQuoteRequest } from "../../../types/artisan";
import { updateArtisanQuoteStatus } from "../../../services/artisan.api";
import { messagingApi } from "../../../services/messagingApi";
import { buildArtisanReplyInitialMessage } from "../../../utils/artisanQuoteMessage";
import { ARTISAN_UI } from "../design/artisanTheme";
import { ArtisanDashboardQuoteCard } from "./ArtisanDashboardQuoteCard";
import { getArtisanCurrency, localizeArtisanError } from "../../../utils/artisanI18n";

type ArtisanQuoteFilter = "all" | "pending" | "responded" | "accepted" | "completed" | "closed";

const FILTER_TABS: Array<{ id: ArtisanQuoteFilter; labelKey: string }> = [
  { id: "all", labelKey: "oa.dash.qtab_all" },
  { id: "pending", labelKey: "oa.dash.qtab_pending" },
  { id: "responded", labelKey: "oa.dash.qtab_responded" },
  { id: "accepted", labelKey: "oa.dash.qtab_accepted" },
  { id: "completed", labelKey: "oa.dash.qtab_completed" },
  { id: "closed", labelKey: "oa.dash.qtab_closed" },
];

interface ArtisanQuotesTabProps {
  quotes: ArtisanQuoteRequest[];
  onRefreshQuotes: () => Promise<void>;
  onOpenChat?: (conversationId?: string) => void;
}

export const ArtisanQuotesTab: React.FC<ArtisanQuotesTabProps> = ({
  quotes,
  onRefreshQuotes,
  onOpenChat,
}) => {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState<ArtisanQuoteFilter>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const currency = getArtisanCurrency(i18n.language);

  const countBy = (key: ArtisanQuoteFilter) =>
    key === "all"
      ? quotes.length
      : key === "closed"
      ? quotes.filter((q) => q.status === "declined" || q.status === "cancelled").length
      : quotes.filter((q) => q.status === key).length;

  const filteredQuotes = quotes.filter((q) =>
    filter === "all"
      ? true
      : filter === "closed"
      ? q.status === "declined" || q.status === "cancelled"
      : q.status === filter
  );

  const handleStatusChange = async (
    quoteId: string,
    status: ArtisanQuoteRequest["status"],
    extra?: { estimatedPrice?: number; artisanNotes?: string; proposedDelay?: string }
  ) => {
    if (status === "responded" && extra?.estimatedPrice !== undefined && extra.estimatedPrice <= 0) {
      toast.error(t("oa.dash.err_price_invalid", { currency }));
      return;
    }
    setUpdatingId(quoteId);
    try {
      const res = await updateArtisanQuoteStatus(quoteId, status, extra);
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.dash.err_quote_update"));
        return;
      }
      toast.success(
        status === "responded"
          ? t("oa.dash.toast_quote_sent")
          : status === "completed"
          ? t("oa.dash.toast_quote_done")
          : t("oa.dash.toast_status_updated")
      );
      await onRefreshQuotes();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? localizeArtisanError(err.message, i18n.language)
          : t("oa.dash.err_quote_update")
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleOpenChat = async (quote: ArtisanQuoteRequest) => {
    if (quote.conversationId) {
      onOpenChat?.(quote.conversationId);
      return;
    }
    setUpdatingId(quote.id);
    try {
      const res = await messagingApi.initiateConversation({
        type: "BRICOLAGE_QUOTE",
        recipientId: quote.clientId,
        context: { quoteRequestId: quote.id },
        initialMessage: buildArtisanReplyInitialMessage({ ...quote, language: i18n.language }),
      });
      const convPayload = res?.data as unknown as { conversation?: { id?: string }; id?: string };
      onOpenChat?.(convPayload?.conversation?.id || convPayload?.id);
    } catch {
      onOpenChat?.();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
            {t("oa.dash.quotes_heading")}
          </h2>
          <p className="text-xs text-[var(--oa-ink-muted)] mt-0.5">
            {t("oa.dash.quotes_sub")}
          </p>
        </div>
        <span className="text-xs font-semibold text-[var(--oa-ink-muted)] tabular-nums">
          {t("oa.dash.quotes_count", { count: quotes.length })}
        </span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`${ARTISAN_UI.filterControl} ${
              filter === tab.id ? ARTISAN_UI.filterActive : ARTISAN_UI.filterIdle
            }`}
          >
            {t(tab.labelKey)} ({countBy(tab.id)})
          </button>
        ))}
      </div>

      {filteredQuotes.length === 0 ? (
        <div className="p-12 text-center bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] text-[var(--oa-ink-muted)] space-y-2">
          <FileText className="w-8 h-8 mx-auto text-[var(--oa-ink-muted)]/50" />
          <p className="font-display text-lg font-semibold text-[var(--oa-ink)]">
            {t("oa.dash.quotes_tab_empty_title")}
          </p>
          <p className="text-xs max-w-md mx-auto">
            {t("oa.dash.quotes_tab_empty_desc")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuotes.map((q) => (
            <ArtisanDashboardQuoteCard
              key={q.id}
              quote={q}
              busy={updatingId === q.id}
              onStatusChange={handleStatusChange}
              onOpenChat={handleOpenChat}
            />
          ))}
        </div>
      )}
    </div>
  );
};
