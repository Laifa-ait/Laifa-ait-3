import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Star, ShieldCheck, Info, MapPin, ArrowUpRight, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanProfile } from "../../../types/artisan";
import { ArtisanSponsoredLsaItem } from "../../../types/artisanAds";
import { trackArtisanAdEvent } from "../../../services/artisanAds.api";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanSponsoredLsaBlockProps {
  items: ArtisanSponsoredLsaItem[];
  onRequestQuote: (artisan: ArtisanProfile, campaignId: string) => void;
}

function getInitials(name: string): string {
  const parts = (name || "A").trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("");
}

export const ArtisanSponsoredLsaBlock: React.FC<ArtisanSponsoredLsaBlockProps> = ({
  items,
  onRequestQuote,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [showWhyAd, setShowWhyAd] = useState(false);

  useEffect(() => {
    items.forEach((item) => {
      trackArtisanAdEvent(item.campaign.id, "impression");
    });
  }, [items]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label={t("oa.ads.lsa_aria", "Artisans sponsorisés dans votre zone")}
      className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-4 sm:p-5 shadow-[var(--oa-shadow-card)] space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold tracking-wide text-[var(--oa-ink)]">
            {t("oa.ads.sponsored", "Sponsorisé")}
          </span>
          <span className="text-[var(--oa-border-strong)]" aria-hidden="true">·</span>
          <span className="text-xs font-medium text-[var(--oa-ink-muted)]">
            {t("oa.ads.lsa_sub", "Artisans mis en avant dans votre secteur")}
          </span>
          <button
            type="button"
            onClick={() => setShowWhyAd((v) => !v)}
            className="inline-flex items-center justify-center w-5 h-5 rounded-md text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] hover:bg-[var(--oa-surface-subtle)] transition-colors cursor-pointer"
            aria-label={t("oa.ads.why_ad", "Pourquoi cette annonce ?")}
            title={t("oa.ads.why_ad", "Pourquoi cette annonce ?")}
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showWhyAd && (
        <div className="text-xs text-[var(--oa-ink-secondary)] bg-[var(--oa-canvas)] border border-[var(--oa-border)] rounded-lg px-3.5 py-2.5 leading-relaxed">
          <strong className="text-[var(--oa-ink)]">
            {t("oa.ads.transparency_title", "Transparence publicitaire :")}
          </strong>{" "}
          {t(
            "oa.ads.transparency_body",
            "Ces artisans indépendants activent une mise en avant locale pour apparaître en tête de recherche. Leur position combine leur pack local et leur Score de Qualité (profil vérifié, avis clients et disponibilité réelle)."
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {items.map(({ campaign, artisan }) => {
          const isUrgentBoost = campaign.format === "urgency_spotlight";
          return (
            <article
              key={campaign.id}
              className="group rounded-xl border border-[var(--oa-border)] hover:border-[var(--oa-border-strong)] bg-[var(--oa-canvas)] hover:bg-[var(--oa-surface)] p-4 flex flex-col justify-between gap-3 transition-all duration-150 hover:shadow-[var(--oa-shadow-card)]"
            >
              <div
                onClick={() => {
                  trackArtisanAdEvent(campaign.id, "click");
                  navigate(`/artisans/profile/${artisan.id}`);
                }}
                className="flex items-start gap-3 cursor-pointer"
              >
                <div className="relative shrink-0">
                  {artisan.avatarUrl ? (
                    <img
                      src={artisan.avatarUrl}
                      alt={artisan.fullName}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover border border-[var(--oa-border)] bg-[var(--oa-surface)]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/15 text-[var(--oa-accent)] font-semibold text-sm flex items-center justify-center">
                      {getInitials(artisan.fullName)}
                    </div>
                  )}
                  {artisan.status === "approved" && (
                    <span
                      className="absolute -bottom-1 -end-1 w-5 h-5 rounded-md bg-[var(--oa-accent)] text-white flex items-center justify-center ring-2 ring-[var(--oa-surface)]"
                      title={t("oa.ads.verified_independent", "Artisan indépendant vérifié")}
                    >
                      <ShieldCheck className="w-3 h-3 stroke-[2.2]" />
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <h3 className="font-semibold text-sm text-[var(--oa-ink)] truncate group-hover:text-[var(--oa-accent)] transition-colors">
                      {artisan.fullName}
                    </h3>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--oa-ink)] tabular-nums shrink-0">
                      <Star className="w-3.5 h-3.5 fill-[var(--oa-gold)] text-[var(--oa-gold)]" />
                      {(artisan.rating || 5).toFixed(1)}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-[var(--oa-ink-secondary)] truncate">
                    {localizeTradeName(artisan.tradeId, artisan.tradeName, i18n.language)}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-[var(--oa-ink-muted)] pt-0.5">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[var(--oa-accent)] shrink-0" />
                      {artisan.commune ? `${artisan.commune}, ` : ""}
                      {artisan.wilaya}
                    </span>
                    {isUrgentBoost && (
                      <span className="inline-flex items-center gap-0.5 text-[var(--oa-accent)] font-semibold shrink-0">
                        <Zap className="w-3 h-3 text-[var(--oa-gold)]" />
                        {t("oa.ads.available_24h", "Dispo 24h")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2.5 border-t border-[var(--oa-border)]">
                <button
                  type="button"
                  onClick={() => {
                    trackArtisanAdEvent(campaign.id, "click");
                    navigate(`/artisans/profile/${artisan.id}`);
                  }}
                  className={`${ARTISAN_UI.secondaryBtn} h-9 px-3 text-xs`}
                >
                  <span>{t("oa.home.profile_short", "Profil")}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--oa-ink-muted)] rtl:-scale-x-100" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackArtisanAdEvent(campaign.id, "lead");
                    onRequestQuote(artisan, campaign.id);
                  }}
                  className={`${ARTISAN_UI.primaryBtn} flex-1 h-9 px-3.5 text-xs`}
                >
                  {t("oa.home.request_quote", "Demander un devis")}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
