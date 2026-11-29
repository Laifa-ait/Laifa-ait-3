import React from "react";
import { ShieldCheck, MapPin, Briefcase, FileText, Star, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanProfile } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanDetailHeroProps {
  artisan: ArtisanProfile;
  onRequestQuote: () => void;
}

export const ArtisanDetailHero: React.FC<ArtisanDetailHeroProps> = ({
  artisan,
  onRequestQuote,
}) => {
  const { t, i18n } = useTranslation();
  const displayName = artisan.professionalName || artisan.fullName;
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";
  const localizedTrade = localizeTradeName(artisan.tradeId, artisan.tradeName, i18n.language);

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl p-6 sm:p-8 border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 sm:gap-5">
          {artisan.avatarUrl ? (
            <img
              loading="lazy"
              decoding="async"
              src={artisan.avatarUrl}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border border-[var(--oa-border)] shrink-0"
            />
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] border border-[var(--oa-accent)]/20 flex items-center justify-center font-display text-2xl font-semibold shrink-0">
              {initial}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--oa-ink)] tracking-[-0.02em] leading-[1.15]">
                {displayName}
              </h1>
              {Boolean(artisan.verifiedAt || artisan.status === "approved") && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--oa-accent)]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t("oa.detail.verified_badge", "Artisan vérifié")}</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm font-semibold text-[var(--oa-accent)]">
              {localizedTrade}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--oa-ink-muted)] pt-0.5">
              <span className="inline-flex items-center gap-1 font-medium text-[var(--oa-ink-secondary)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
                {artisan.commune}, {artisan.wilaya}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[var(--oa-ink-secondary)] tabular-nums">
                <Briefcase className="w-3.5 h-3.5 text-[var(--oa-ink-muted)] shrink-0" />
                {artisan.yearsOfExperience || 1} {t("oa.detail.experience", "ans d'expérience")}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--oa-ink)] tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[var(--oa-gold)] text-[var(--oa-gold)] shrink-0" />
                {(artisan.rating || 5).toFixed(1)} ({artisan.reviewCount || 0})
              </span>
              {Boolean(artisan.completedJobsCount && artisan.completedJobsCount > 0) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--oa-accent)] tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {artisan.completedJobsCount} {t("oa.detail.completed_jobs", "missions réalisées")}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={onRequestQuote}
            className={`${ARTISAN_UI.primaryBtn} h-11 px-6 text-xs sm:text-sm`}
          >
            <FileText className="w-4 h-4" />
            <span>{t("oa.detail.free_quote_cta", "Demander un devis gratuit")}</span>
          </button>
        </div>
      </div>

      {artisan.bio && (
        <div className="pt-4 border-t border-[var(--oa-border)] text-xs sm:text-sm text-[var(--oa-ink-secondary)] leading-relaxed">
          <p className="font-semibold text-[var(--oa-ink)] mb-1">
            {t("oa.detail.about", "Présentation")}
          </p>
          <p className="whitespace-pre-line">{artisan.bio}</p>
        </div>
      )}
    </div>
  );
};
