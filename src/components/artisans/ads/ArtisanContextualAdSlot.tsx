import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanAdCampaign } from "../../../types/artisanAds";
import { trackArtisanAdEvent } from "../../../services/artisanAds.api";

interface ArtisanContextualAdSlotProps {
  ads: ArtisanAdCampaign[];
  activeTradeLabel?: string;
}

export const ArtisanContextualAdSlot: React.FC<ArtisanContextualAdSlotProps> = ({
  ads,
  activeTradeLabel,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    ads.forEach((ad) => trackArtisanAdEvent(ad.id, "impression"));
  }, [ads]);

  if (ads.length === 0) return null;

  const handleOpenAd = (ad: ArtisanAdCampaign) => {
    trackArtisanAdEvent(ad.id, "click");
    if (!ad.targetUrl) return;
    if (ad.targetUrl.startsWith("/")) {
      navigate(ad.targetUrl);
    } else if (/^https?:\/\//i.test(ad.targetUrl)) {
      window.location.assign(ad.targetUrl);
    }
  };

  return (
    <section
      aria-label={t("oa.ads.contextual_aria", "Matériel et fournitures sponsorisés")}
      className="space-y-2.5 pt-2"
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-[var(--oa-ink)]">
            {t("oa.ads.sponsored", "Sponsorisé")}
          </span>
          <span className="text-[var(--oa-border-strong)]" aria-hidden="true">·</span>
          <span className="text-xs font-medium text-[var(--oa-ink-muted)]">
            {activeTradeLabel
              ? `${t("oa.ads.contextual_prefix", "Matériel & fournitures —")} ${activeTradeLabel}`
              : t("oa.ads.contextual_default", "Matériel & fournitures pour vos travaux")}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ads.map((ad) => (
          <button
            key={ad.id}
            type="button"
            onClick={() => handleOpenAd(ad)}
            className="text-start group bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] hover:border-[var(--oa-border-strong)] p-3 flex items-center gap-3 transition-all hover:shadow-[var(--oa-shadow-card)] cursor-pointer"
          >
            <div className="w-16 h-16 rounded-lg bg-[var(--oa-surface-subtle)] overflow-hidden shrink-0 flex items-center justify-center border border-[var(--oa-border)]">
              {ad.imageUrl && (/^https:\/\//i.test(ad.imageUrl) || ad.imageUrl.startsWith("/")) ? (
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <ShoppingBag className="w-5 h-5 text-[var(--oa-ink-muted)]" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-medium text-[var(--oa-ink-muted)] truncate">
                  {ad.advertiserName}
                </span>
                <ExternalLink className="w-3 h-3 text-[var(--oa-ink-muted)] group-hover:text-[var(--oa-accent)] shrink-0" />
              </div>
              <p className="text-xs font-semibold text-[var(--oa-ink)] line-clamp-1 group-hover:text-[var(--oa-accent)] transition-colors">
                {ad.title}
              </p>
              <p className="text-[11px] text-[var(--oa-ink-muted)] line-clamp-2 leading-snug">
                {ad.description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
