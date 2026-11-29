import React, { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Megaphone, CheckCircle2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { ArtisanProfile } from "../../../types/artisan";
import {
  ArtisanAdCampaign, ArtisanAdPack, ArtisanQualityBreakdown, INDIVIDUAL_ARTISAN_AD_PACKS,
} from "../../../types/artisanAds";
import {
  createMyArtisanBoost, fetchMyArtisanAdDashboard, toggleMyArtisanBoost,
} from "../../../services/artisanAds.api";
import { ALGERIA_WILAYAS } from "../../../constants/wilayas";
import { ArtisanCampaignsHistoryList, ArtisanQualityScoreCard } from "./ArtisanQualityScoreCard";
import { ARTISAN_UI } from "../design/artisanTheme";
import { formatArtisanAmount, localizeArtisanError } from "../../../utils/artisanI18n";
import { localizeAdPack } from "../../../locales/artisan/dashboardAds";

interface ArtisanAdsCampaignTabProps {
  profile: ArtisanProfile;
}

export const ArtisanAdsCampaignTab: React.FC<ArtisanAdsCampaignTabProps> = ({ profile }) => {
  const { t, i18n } = useTranslation();
  const [campaigns, setCampaigns] = useState<ArtisanAdCampaign[]>([]);
  const [quality, setQuality] = useState<ArtisanQualityBreakdown>({ score: 50, items: [] });
  const [packs, setPacks] = useState<ArtisanAdPack[]>(INDIVIDUAL_ARTISAN_AD_PACKS);
  const [selectedPackId, setSelectedPackId] = useState<string>("lsa_week_7d");
  const [selectedWilayas, setSelectedWilayas] = useState<string[]>([profile.wilaya]);
  const [paymentRef, setPaymentRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMyArtisanAdDashboard();
      if (data) {
        setCampaigns(data.campaigns);
        setQuality(data.quality);
        if (data.packs.length > 0) setPacks(data.packs);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleWilaya = (wilayaName: string) => {
    setSelectedWilayas((prev) => {
      if (prev.includes(wilayaName)) {
        return prev.length > 1 ? prev.filter((w) => w !== wilayaName) : prev;
      }
      if (prev.length >= 3) {
        toast.error(t("oa.ads.err_max_wilayas"));
        return prev;
      }
      return [...prev, wilayaName];
    });
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createMyArtisanBoost({
        packId: selectedPackId,
        targetWilayas: selectedWilayas,
        paymentReference: paymentRef.trim() || undefined,
      });
      if (res.success) {
        toast.success(t("oa.ads.toast_created"));
        setPaymentRef("");
        await loadDashboard();
      } else {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.ads.err_create"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePause = async (campaignId: string) => {
    const res = await toggleMyArtisanBoost(campaignId);
    if (res.success) {
      toast.success(
        res.data?.status === "paused" ? t("oa.ads.toast_paused") : t("oa.ads.toast_resumed")
      );
      await loadDashboard();
    } else {
      toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.ads.err_action"));
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <RefreshCw className="w-6 h-6 animate-spin text-[var(--oa-accent)] mx-auto" />
      </div>
    );
  }

  const localizedPacks = packs.map((p) => localizeAdPack(p, i18n.language));
  const selectedPack = localizedPacks.find((p) => p.id === selectedPackId) || localizedPacks[0];
  const formattedSelectedAmount = selectedPack
    ? formatArtisanAmount(selectedPack.priceDzd, i18n.language)
    : "";

  return (
    <div className="space-y-6">
      <ArtisanQualityScoreCard quality={quality} />

      <form
        onSubmit={handleCreateCampaign}
        className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-[var(--oa-border)] pb-3.5">
          <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[var(--oa-accent)] shrink-0" />
            <span>{t("oa.ads.heading")}</span>
          </h2>
          <p className="text-xs text-[var(--oa-ink-muted)] mt-1">{t("oa.ads.subheading")}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {localizedPacks.map((pack) => {
            const isSelected = pack.id === selectedPackId;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => setSelectedPackId(pack.id)}
                className={`text-start p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "bg-[var(--oa-accent-tint)] border-[var(--oa-accent)] shadow-xs"
                    : "bg-[var(--oa-canvas)] border-[var(--oa-border)] hover:border-[var(--oa-border-strong)]"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-[var(--oa-ink)]">{pack.name}</span>
                    {pack.popular && (
                      <span className="text-[10px] font-semibold text-[var(--oa-gold)]">
                        {t("oa.ads.recommended")}
                      </span>
                    )}
                  </div>
                  <p className="font-display text-2xl font-semibold text-[var(--oa-ink)] tabular-nums leading-tight">
                    {formatArtisanAmount(pack.priceDzd, i18n.language)}
                  </p>
                  <p className="text-[11px] text-[var(--oa-ink-muted)] leading-snug">{pack.tagline}</p>
                </div>

                <ul className="space-y-1 text-[11px] text-[var(--oa-ink-secondary)] border-t border-[var(--oa-border)] pt-2.5">
                  {pack.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[var(--oa-accent)] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
              {t("oa.ads.target_wilayas", { count: selectedWilayas.length })}
            </label>
            <select
              onChange={(e) => {
                if (e.target.value) handleToggleWilaya(e.target.value);
                e.target.value = "";
              }}
              className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
              defaultValue=""
            >
              <option value="">{t("oa.ads.add_wilaya_ph")}</option>
              {ALGERIA_WILAYAS.map((w) => (
                <option key={w.code} value={w.name}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedWilayas.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => handleToggleWilaya(w)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[var(--oa-border)] text-[var(--oa-ink)] text-xs font-medium cursor-pointer"
                >
                  {w} ×
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
              {t("oa.ads.payment_ref_label")}
            </label>
            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder={t("oa.ads.payment_ref_ph")}
              className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
            />
            <p className="text-[11px] text-[var(--oa-ink-muted)] tabular-nums">
              {t("oa.ads.selected_summary", {
                amount: formattedSelectedAmount,
                days: selectedPack?.durationDays || 0,
              })}
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[var(--oa-border)]">
          <button
            type="submit"
            disabled={submitting}
            className={`${ARTISAN_UI.primaryBtn} h-10 px-6 text-xs disabled:opacity-60`}
          >
            {submitting
              ? t("oa.dash.form_saving")
              : t("oa.ads.activate_cta", {
                  name: selectedPack?.name || "",
                  amount: formattedSelectedAmount,
                })}
          </button>
        </div>
      </form>

      <ArtisanCampaignsHistoryList campaigns={campaigns} onTogglePause={handleTogglePause} />
    </div>
  );
};
