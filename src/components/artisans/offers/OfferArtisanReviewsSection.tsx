import React from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Star, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanOffer } from "../../../types/artisanOffers";
import { ArtisanReview } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";

interface OfferArtisanReviewsSectionProps {
  offer: ArtisanOffer;
  reviews: ArtisanReview[];
}

export const OfferArtisanReviewsSection: React.FC<OfferArtisanReviewsSectionProps> = ({
  offer,
  reviews,
}) => {
  const { t } = useTranslation();

  return (
    <>
      <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-lg bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/20 flex items-center justify-center font-display text-base font-semibold text-[var(--oa-accent)] overflow-hidden shrink-0">
            {offer.artisanAvatarUrl ? (
              <img
                src={offer.artisanAvatarUrl}
                alt={offer.artisanName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              offer.artisanName.charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--oa-ink)] flex items-center gap-1.5">
              <span>{offer.artisanName}</span>
              {offer.artisanVerified && <BadgeCheck className="w-4 h-4 text-[var(--oa-accent)]" />}
            </p>
            <p className="text-xs text-[var(--oa-ink-muted)]">
              {t("oa.offer.independent_artisan", "Artisan indépendant")} · {offer.artisanYearsExp}{" "}
              {t("oa.detail.experience", "ans d'expérience")} · {offer.wilaya}
            </p>
            <div className="flex items-center gap-1.5 text-xs mt-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[var(--oa-gold)] text-[var(--oa-gold)]" />
              <span className="font-semibold text-[var(--oa-ink)]">{(offer.artisanRating || 5).toFixed(1)}</span>
              <span className="text-[var(--oa-ink-muted)]">
                ({offer.artisanReviewCount || reviews.length} {t("oa.offer.verified_reviews", "avis vérifiés")})
              </span>
            </div>
          </div>
        </div>

        <Link
          to={`/artisans/profile/${encodeURIComponent(offer.artisanId)}`}
          className={`${ARTISAN_UI.secondaryBtn} h-9 px-4 text-xs shrink-0`}
        >
          <span>{t("oa.offer.view_profile", "Voir le profil")}</span>
          <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
        </Link>
      </div>

      <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
          {t("oa.offer.client_reviews", "Avis clients")} ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-[var(--oa-ink-muted)]">
            {t("oa.offer.no_reviews_yet", "Aucun avis publié pour le moment. Les avis sont déposés après une prestation.")}
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.slice(0, 6).map((rev) => (
              <div key={rev.id} className="p-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--oa-ink)]">{rev.clientName}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--oa-ink)] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[var(--oa-gold)] text-[var(--oa-gold)]" />
                    {rev.rating.toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
