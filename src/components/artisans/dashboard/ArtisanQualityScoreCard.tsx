import React from "react";
import { useTranslation } from "react-i18next";
import {
  TrendingUp,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Eye,
  MousePointerClick,
  PhoneCall,
} from "lucide-react";
import {
  ArtisanAdCampaign,
  ArtisanQualityBreakdown,
} from "../../../types/artisanAds";
import { formatArtisanAmount } from "../../../utils/artisanI18n";

const STATUS_META: Record<string, { labelKey: string; cls: string }> = {
  active: { labelKey: "oa.ads.st_active", cls: "text-[var(--oa-accent)]" },
  pending_payment: { labelKey: "oa.ads.st_pending", cls: "text-[var(--oa-gold)]" },
  paused: { labelKey: "oa.ads.st_paused", cls: "text-[var(--oa-ink-muted)]" },
  ended: { labelKey: "oa.ads.st_ended", cls: "text-[var(--oa-ink-muted)]" },
  rejected: { labelKey: "oa.ads.st_rejected", cls: "text-rose-700" },
};

export const ArtisanQualityScoreCard: React.FC<{ quality: ArtisanQualityBreakdown }> = ({
  quality,
}) => {
  const { t } = useTranslation();
  return (
    <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div className="space-y-1.5 max-w-xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--oa-ink)]">
          <TrendingUp className="w-4 h-4 text-[var(--oa-accent)]" />
          <span className="tabular-nums">
            {t("oa.ads.quality_heading", { score: quality.score })}
          </span>
        </div>
        <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed">
          {t("oa.ads.quality_desc_pre")}{" "}
          <strong>{t("oa.ads.quality_desc_strong")}</strong>
          {t("oa.ads.quality_desc_post")}
        </p>
        <div className="w-full max-w-md h-2 rounded-full bg-[var(--oa-surface-subtle)] overflow-hidden mt-2">
          <div
            className="h-full bg-[var(--oa-accent)] rounded-full transition-all duration-300"
            style={{ width: `${quality.score}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        {quality.items.map((item) => (
          <div key={item.key} className="flex items-center gap-1.5 text-[var(--oa-ink-secondary)]">
            {item.completed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-[var(--oa-border-strong)] shrink-0" />
            )}
            <span className={item.completed ? "text-[var(--oa-ink)]" : "text-[var(--oa-ink-muted)]"}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ArtisanCampaignsHistoryList: React.FC<{
  campaigns: ArtisanAdCampaign[];
  onTogglePause: (campaignId: string) => void;
}> = ({ campaigns, onTogglePause }) => {
  const { t, i18n } = useTranslation();

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] p-5 space-y-3">
      <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
        {t("oa.ads.my_campaigns", { count: campaigns.length })}
      </h3>

      {campaigns.length === 0 ? (
        <p className="text-xs text-[var(--oa-ink-muted)] py-4">
          {t("oa.ads.no_campaigns")}
        </p>
      ) : (
        <div className="space-y-2.5">
          {campaigns.map((c) => {
            const status = STATUS_META[c.status] || STATUS_META.paused;
            const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0.0";
            return (
              <div
                key={c.id}
                className="p-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[var(--oa-ink)]">{c.title}</span>
                    <span className={`text-[11px] font-semibold ${status.cls}`}>
                      · {t(status.labelKey)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--oa-ink-muted)] tabular-nums">
                    {t("oa.ads.meta_line", {
                      wilayas: c.targetWilayas.join(", "),
                      budget: formatArtisanAmount(c.budgetDzd, i18n.language),
                      score: c.qualityScore,
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs tabular-nums">
                  <span
                    className="inline-flex items-center gap-1 text-[var(--oa-ink-secondary)]"
                    title={t("oa.ads.impressions")}
                  >
                    <Eye className="w-3.5 h-3.5 text-[var(--oa-ink-muted)]" /> {c.impressions}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[var(--oa-ink-secondary)]"
                    title={t("oa.ads.clicks")}
                  >
                    <MousePointerClick className="w-3.5 h-3.5 text-[var(--oa-ink-muted)]" /> {c.clicks} ({ctr}%)
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[var(--oa-accent)] font-semibold"
                    title={t("oa.ads.leads")}
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> {c.leadsCount}
                  </span>

                  {(c.status === "active" || c.status === "paused") && (
                    <button
                      type="button"
                      onClick={() => onTogglePause(c.id)}
                      className="h-8 px-3 rounded-lg border border-[var(--oa-border-strong)] bg-[var(--oa-surface)] hover:bg-[var(--oa-surface-subtle)] text-xs font-semibold text-[var(--oa-ink)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {c.status === "active" ? (
                        <>
                          <Pause className="w-3 h-3" /> {t("oa.dash.action_pause")}
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" /> {t("oa.ads.resume")}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
