import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanAdCampaign } from "../../../types/artisanAds";
import { trackArtisanAdEvent } from "../../../services/artisanAds.api";
import { ARTISAN_UI } from "../design/artisanTheme";

interface ArtisanNativeBannerAdProps {
  banner: ArtisanAdCampaign | null;
}

export const ArtisanNativeBannerAd: React.FC<ArtisanNativeBannerAdProps> = ({ banner }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    if (banner) {
      trackArtisanAdEvent(banner.id, "impression");
    }
  }, [banner]);

  if (!banner) return null;

  const handleClick = () => {
    trackArtisanAdEvent(banner.id, "click");
    if (!banner.targetUrl) return;
    if (banner.targetUrl.startsWith("/")) {
      navigate(banner.targetUrl);
    } else if (/^https?:\/\//i.test(banner.targetUrl)) {
      window.location.assign(banner.targetUrl);
    }
  };

  return (
    <aside
      aria-label={t("oa.ads.native_aria", "Annonce sponsorisée")}
      className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--oa-shadow-card)]"
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        {banner.imageUrl && (/^https:\/\//i.test(banner.imageUrl) || banner.imageUrl.startsWith("/")) && (
          <img
            src={banner.imageUrl}
            alt={banner.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-20 sm:h-16 rounded-lg object-cover border border-[var(--oa-border)] shrink-0"
          />
        )}
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="font-semibold text-[var(--oa-ink)]">
              {t("oa.ads.ad_label", "Annonce")}
            </span>
            <span className="text-[var(--oa-border-strong)]" aria-hidden="true">·</span>
            <span className="font-medium text-[var(--oa-ink-muted)] truncate">{banner.advertiserName}</span>
          </div>
          <h3 className="text-sm sm:text-base font-semibold text-[var(--oa-ink)] leading-snug">
            {banner.title}
          </h3>
          <p className="text-xs text-[var(--oa-ink-secondary)] line-clamp-2 max-w-2xl">
            {banner.description}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleClick}
        className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs shrink-0`}
      >
        <span>{banner.ctaLabel || t("oa.ads.discover", "Découvrir")}</span>
        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
      </button>
    </aside>
  );
};
