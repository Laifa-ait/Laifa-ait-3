import React from "react";
import { useTranslation } from "react-i18next";
import {
  Briefcase,
  Eye,
  FileText,
  Star,
  PlusCircle,
  MessageSquare,
  Megaphone,
  ArrowRight,
  Clock,
} from "lucide-react";
import { ArtisanProfile, ArtisanQuoteRequest } from "../../../types/artisan";
import { ArtisanOffer } from "../../../types/artisanOffers";
import { ArtisanDashboardTab } from "./ArtisanDashboardLayout";
import { ARTISAN_UI } from "../design/artisanTheme";

interface ArtisanOverviewTabProps {
  profile: ArtisanProfile;
  offers: ArtisanOffer[];
  quotes: ArtisanQuoteRequest[];
  onNavigateTab: (tab: ArtisanDashboardTab) => void;
}

export const ArtisanOverviewTab: React.FC<ArtisanOverviewTabProps> = ({
  profile,
  offers,
  quotes,
  onNavigateTab,
}) => {
  const { t } = useTranslation();
  const activeOffersCount = offers.filter((o) => o.status === "active").length;
  const totalOfferViews = offers.reduce((acc, o) => acc + (o.viewsCount || 0), 0);
  const pendingQuotes = quotes.filter((q) => q.status === "pending");

  const kpis = [
    {
      label: t("oa.dash.kpi_active_services"),
      value: activeOffersCount,
      sub: t("oa.dash.kpi_total_sub", { count: offers.length }),
      Icon: Briefcase,
    },
    {
      label: t("oa.dash.kpi_views"),
      value: totalOfferViews,
      sub: t("oa.dash.kpi_views_sub"),
      Icon: Eye,
    },
    {
      label: t("oa.dash.kpi_quotes"),
      value: quotes.length,
      sub: t("oa.dash.kpi_quotes_sub", { count: pendingQuotes.length }),
      Icon: FileText,
    },
    {
      label: t("oa.dash.kpi_rating"),
      value: `${(profile.rating || 5).toFixed(1)} / 5`,
      sub: t("oa.dash.kpi_reviews_sub", { count: profile.reviewCount || 0 }),
      Icon: Star,
    },
  ];

  return (
    <div className="space-y-6">
      {profile.status !== "approved" && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 space-y-1">
            <p className="font-semibold">{t("oa.dash.pending_banner_title")}</p>
            <p className="leading-relaxed">{t("oa.dash.pending_banner_desc")}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.Icon;
          return (
            <div
              key={kpi.label}
              className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--oa-ink-muted)]">{kpi.label}</span>
                <Icon className="w-4 h-4 text-[var(--oa-accent)]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--oa-ink)] tabular-nums">{kpi.value}</p>
                <p className="text-[11px] text-[var(--oa-ink-muted)] mt-0.5">{kpi.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab("publish")}
          className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] hover:border-[var(--oa-accent)] p-5 text-start transition-colors cursor-pointer space-y-2"
        >
          <div className="w-9 h-9 rounded-lg bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center">
            <PlusCircle className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-[var(--oa-ink)]">{t("oa.dash.card_publish_title")}</p>
          <p className="text-xs text-[var(--oa-ink-muted)] leading-relaxed">
            {t("oa.dash.card_publish_desc")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("messages")}
          className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] hover:border-[var(--oa-accent)] p-5 text-start transition-colors cursor-pointer space-y-2"
        >
          <div className="w-9 h-9 rounded-lg bg-[var(--oa-surface-subtle)] text-[var(--oa-ink)] flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-[var(--oa-ink)]">{t("oa.dash.tab_messages_long")}</p>
          <p className="text-xs text-[var(--oa-ink-muted)] leading-relaxed">
            {t("oa.dash.card_messages_desc")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("ads")}
          className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] hover:border-[var(--oa-gold)] p-5 text-start transition-colors cursor-pointer space-y-2"
        >
          <div className="w-9 h-9 rounded-lg bg-[#f9efe1] text-[var(--oa-gold)] flex items-center justify-center">
            <Megaphone className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-[var(--oa-ink)]">{t("oa.dash.tab_ads_long")}</p>
          <p className="text-xs text-[var(--oa-ink-muted)] leading-relaxed">
            {t("oa.dash.card_ads_desc")}
          </p>
        </button>
      </div>

      <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--oa-ink)]">
              {t("oa.dash.pending_quotes_title")}
            </h2>
            <p className="text-xs text-[var(--oa-ink-muted)]">
              {t("oa.dash.pending_quotes_sub")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("quotes")}
            className={ARTISAN_UI.sectionLink}
          >
            <span>{t("oa.dash.see_all")}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        {pendingQuotes.length === 0 ? (
          <p className="text-xs text-[var(--oa-ink-muted)] py-5 text-center bg-[var(--oa-canvas)] rounded-lg border border-[var(--oa-border)]">
            {t("oa.dash.no_pending_quotes")}
          </p>
        ) : (
          <div className="divide-y divide-[var(--oa-border)]">
            {pendingQuotes.slice(0, 4).map((q) => (
              <div
                key={q.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--oa-ink)] truncate">
                    {q.offerTitle || q.title}
                  </p>
                  <p className="text-[11px] text-[var(--oa-ink-muted)] truncate">
                    {q.clientName} · {q.commune}, {q.wilaya}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab("quotes")}
                  className={`${ARTISAN_UI.primaryBtn} h-8 px-3.5 text-xs self-start sm:self-auto`}
                >
                  {t("oa.dash.price_quote_cta")}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
