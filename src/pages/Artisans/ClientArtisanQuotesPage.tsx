import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FileText,
  Search,
  RefreshCw,
  ChevronLeft,
  Wrench,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { fetchClientMyRequests } from "../../services/artisan.api";
import { ArtisanQuoteRequest } from "../../types/artisan";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { ClientQuoteCard } from "../../components/artisans/quotes/ClientQuoteCard";
import { ARTISAN_UI } from "../../components/artisans/design/artisanTheme";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";

type QuoteFilter = "all" | "pending" | "responded" | "accepted" | "completed" | "closed";

export const ClientArtisanQuotesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, loading: authLoading } = useAuth();
  const [quotes, setQuotes] = useState<ArtisanQuoteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<QuoteFilter>("all");

  useArtisanSeo({
    title: t("oa.quotes.seo_title"),
    description: t("oa.quotes.seo_desc"),
    canonicalPath: "/artisans/mes-demandes",
    noIndex: true,
  });

  const loadQuotes = useCallback(async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchClientMyRequests();
      setQuotes(data);
    } catch {
      setErrorMsg(t("oa.quotes.load_error"));
    } finally {
      setLoading(false);
    }
  }, [currentUser, t]);

  useEffect(() => {
    if (authLoading) return;
    if (!currentUser) {
      navigate(buildArtisanAuthUrl("/artisans/mes-demandes", "login"), { replace: true });
      return;
    }
    loadQuotes();
  }, [currentUser, authLoading, loadQuotes, navigate]);

  const countBy = (key: QuoteFilter) => {
    if (key === "all") return quotes.length;
    if (key === "closed") return quotes.filter((q) => q.status === "declined" || q.status === "cancelled").length;
    return quotes.filter((q) => q.status === key).length;
  };

  const filteredQuotes = quotes.filter((q) => {
    if (filter === "all") return true;
    if (filter === "closed") return q.status === "declined" || q.status === "cancelled";
    return q.status === filter;
  });

  const tabs: Array<{ id: QuoteFilter; label: string }> = [
    { id: "all", label: t("oa.quotes.tab_all") },
    { id: "responded", label: t("oa.quotes.tab_responded") },
    { id: "pending", label: t("oa.quotes.tab_pending") },
    { id: "accepted", label: t("oa.quotes.tab_active") },
    { id: "completed", label: t("oa.quotes.tab_completed") },
    { id: "closed", label: t("oa.quotes.tab_closed") },
  ];

  return (
    <OlmaArtisanShell activeTab="quotes">
      <div className="py-6 sm:py-8 max-w-5xl mx-auto space-y-5">
        <div className="flex items-center gap-2 text-xs text-[var(--oa-ink-muted)]">
          <button
            type="button"
            onClick={() => navigate("/artisans")}
            className="hover:text-[var(--oa-ink)] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{t("oa.quotes.breadcrumb_offers")}</span>
          </button>
          <span>/</span>
          <span className="font-semibold text-[var(--oa-ink)]">{t("oa.quotes.title")}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--oa-border)]">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--oa-ink)] tracking-[-0.02em] leading-[1.15]">
                {t("oa.quotes.title")}
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--oa-ink-muted)] mt-1">
                {t("oa.quotes.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => navigate("/artisans/messages")}
              className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t("oa.quotes.messaging_btn")}</span>
            </button>
            <button
              type="button"
              onClick={loadQuotes}
              disabled={loading}
              className={`${ARTISAN_UI.secondaryBtn} h-9 px-3.5 text-xs`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{t("oa.quotes.refresh_btn")}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)]">
            <p className="text-[11px] font-medium text-[var(--oa-ink-muted)]">{t("oa.quotes.kpi_to_validate")}</p>
            <p className="font-display text-2xl font-semibold text-[var(--oa-accent)] tabular-nums mt-1 leading-none">
              {countBy("responded")}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)]">
            <p className="text-[11px] font-medium text-[var(--oa-ink-muted)]">{t("oa.quotes.kpi_in_progress")}</p>
            <p className="font-display text-2xl font-semibold text-[var(--oa-ink)] tabular-nums mt-1 leading-none">
              {countBy("accepted")}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)]">
            <p className="text-[11px] font-medium text-[var(--oa-ink-muted)]">{t("oa.quotes.kpi_completed")}</p>
            <p className="font-display text-2xl font-semibold text-[var(--oa-gold)] tabular-nums mt-1 leading-none">
              {countBy("completed")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const count = countBy(tab.id);
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`${ARTISAN_UI.filterControl} ${
                  active ? ARTISAN_UI.filterActive : ARTISAN_UI.filterIdle
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-700">
            <span className="font-semibold">{errorMsg}</span>
            <button type="button" onClick={loadQuotes} className="underline font-semibold cursor-pointer">
              {t("oa.quotes.retry")}
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] animate-pulse" />
            ))}
          </div>
        ) : filteredQuotes.length === 0 ? (
          <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-lg bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center mx-auto">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
                {t("oa.quotes.empty_cat_title")}
              </h3>
              <p className="text-xs text-[var(--oa-ink-muted)] mt-1">
                {t("oa.quotes.empty_cat_desc")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/artisans")}
              className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>{t("oa.quotes.explore_offers")}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuotes.map((quote) => (
              <ClientQuoteCard key={quote.id} quote={quote} onUpdated={loadQuotes} />
            ))}
          </div>
        )}
      </div>
    </OlmaArtisanShell>
  );
};
