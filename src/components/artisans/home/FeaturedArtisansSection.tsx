import React from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck, MapPin, Star, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanProfile } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface FeaturedArtisansSectionProps {
  artisans: ArtisanProfile[];
  loading?: boolean;
  onRequestQuote: (artisan: ArtisanProfile) => void;
}

function getInitials(name: string): string {
  const parts = (name || "A").trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("");
}

export const FeaturedArtisansSection: React.FC<FeaturedArtisansSectionProps> = React.memo(
  ({ artisans, loading = false, onRequestQuote }) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();

    if (loading) {
      return (
        <section aria-label={t("oa.home.featured_title", "Artisans vérifiés")} className="space-y-4">
          <div className="space-y-1">
            <h2 className={ARTISAN_UI.sectionHeading}>
              {t("oa.home.featured_title", "Artisans vérifiés")}
            </h2>
            <p className={ARTISAN_UI.sectionSubtitle}>
              {t("oa.home.featured_loading_sub", "Découvrez des professionnels qualifiés près de chez vous.")}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-4 space-y-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[var(--oa-surface-subtle)] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-3/4 bg-[var(--oa-surface-subtle)] rounded" />
                    <div className="h-3 w-1/2 bg-[var(--oa-surface-subtle)] rounded" />
                  </div>
                </div>
                <div className="h-8 w-full bg-[var(--oa-surface-subtle)] rounded-lg" />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (artisans.length === 0) return null;

    const countLabel =
      artisans.length === 1
        ? `1 ${t("oa.home.featured_one", "artisan mis en avant")}`
        : `${artisans.length} ${t("oa.home.featured_other", "artisans mis en avant")}`;

    return (
      <section aria-label={t("oa.home.featured_title", "Artisans vérifiés")} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 className={ARTISAN_UI.sectionHeading}>
              {t("oa.home.featured_title", "Artisans vérifiés")}
            </h2>
            <p className={ARTISAN_UI.sectionSubtitle}>
              {t("oa.home.featured_sub", "Professionnels validés disponibles pour vos projets et dépannages.")}
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--oa-ink-muted)] tabular-nums">
            {countLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {artisans.map((artisan) => (
            <article
              key={artisan.id}
              className={`${ARTISAN_UI.card} group p-4 sm:p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5`}
            >
              <div
                onClick={() => navigate(`/artisans/profile/${artisan.id}`)}
                className="space-y-3 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/15 text-[var(--oa-accent)] font-semibold text-sm flex items-center justify-center overflow-hidden shrink-0">
                    {artisan.avatarUrl ? (
                      <img
                        src={artisan.avatarUrl}
                        alt={artisan.fullName}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(artisan.fullName)
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="text-sm font-semibold text-[var(--oa-ink)] group-hover:text-[var(--oa-accent)] transition-colors flex items-center gap-1 truncate">
                      <span className="truncate">{artisan.fullName}</span>
                      {artisan.status === "approved" && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
                      )}
                    </h3>
                    <p className="text-xs font-medium text-[var(--oa-accent)] truncate">
                      {localizeTradeName(artisan.tradeId, artisan.tradeName, i18n.language)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11.5px] text-[var(--oa-ink-muted)] truncate max-w-full">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {artisan.commune ? `${artisan.commune}, ` : ""}
                        {artisan.wilaya}
                      </span>
                    </p>
                  </div>
                </div>

                {artisan.bio && (
                  <p className="text-xs text-[var(--oa-ink-secondary)] line-clamp-2 leading-relaxed">
                    {artisan.bio}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 text-xs text-[var(--oa-ink-muted)] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[var(--oa-gold)] text-[var(--oa-gold)]" />
                    <span className="font-semibold text-[var(--oa-ink)]">
                      {(artisan.rating || 5).toFixed(1)}
                    </span>
                    <span>({artisan.reviewCount || 0})</span>
                  </span>
                  <span className="text-[11.5px] font-medium text-[var(--oa-ink-secondary)]">
                    {artisan.yearsOfExperience > 0
                      ? `${artisan.yearsOfExperience} ${t("oa.home.years_exp", "ans d'exp.")}`
                      : artisan.isAvailable
                      ? t("oa.home.available", "Disponible")
                      : t("oa.home.on_appointment", "Sur rendez-vous")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-[var(--oa-border)]">
                <button
                  type="button"
                  onClick={() => navigate(`/artisans/profile/${artisan.id}`)}
                  className={`${ARTISAN_UI.secondaryBtn} h-9 px-3 text-xs`}
                >
                  <span>{t("oa.home.profile_short", "Profil")}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--oa-ink-muted)] rtl:-scale-x-100" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestQuote(artisan)}
                  className={`${ARTISAN_UI.primaryBtn} flex-1 h-9 px-3 text-xs`}
                >
                  {t("oa.home.free_quote", "Devis gratuit")}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }
);

FeaturedArtisansSection.displayName = "FeaturedArtisansSection";
