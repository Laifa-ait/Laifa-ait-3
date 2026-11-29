import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Star, BadgeCheck, ArrowUpRight, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanOffer, formatOfferPriceLabel } from "../../../types/artisanOffers";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanOfferCardProps {
  offer: ArtisanOffer;
  isBoosted?: boolean;
}

export const ArtisanOfferCard: React.FC<ArtisanOfferCardProps> = ({
  offer,
  isBoosted = false,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
  const priceLabel = formatOfferPriceLabel(offer, i18n.language);
  const localizedTrade = localizeTradeName(offer.tradeId, offer.tradeName, i18n.language);
  const coverSrc = !imgFailed ? offer.coverImageUrl || offer.images[0] || "" : "";
  const showSponsored = Boolean(offer.isSponsored || isBoosted);

  return (
    <article
      onClick={() => navigate(`/artisans/offres/${offer.id}`)}
      className={`${ARTISAN_UI.card} group overflow-hidden flex flex-col cursor-pointer hover:-translate-y-0.5`}
    >
      <div className="relative w-full aspect-[4/3] bg-[var(--oa-surface-subtle)] overflow-hidden border-b border-[var(--oa-border)]">
        {coverSrc ? (
          <img
            loading="lazy"
            decoding="async"
            src={coverSrc}
            alt={offer.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-muted)] gap-2 px-4 text-center">
            <Wrench className="w-6 h-6 stroke-[1.4]" />
            <span className="text-xs font-medium">{localizedTrade}</span>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--oa-ink-muted)] truncate">
            <span className="font-semibold text-[var(--oa-accent)] truncate">
              {localizedTrade}
            </span>
            {offer.isAvailable && (
              <>
                <span aria-hidden="true" className="text-[var(--oa-border-strong)]">·</span>
                <span className="text-[var(--oa-ink-secondary)] font-medium shrink-0">
                  {t("oa.home.available", "Disponible")}
                </span>
              </>
            )}
            {showSponsored && (
              <>
                <span aria-hidden="true" className="text-[var(--oa-border-strong)]">·</span>
                <span className="shrink-0">{t("oa.ads.sponsored", "Sponsorisé")}</span>
              </>
            )}
          </div>

          <h3 className="text-[15.5px] font-semibold text-[var(--oa-ink)] leading-snug line-clamp-2 group-hover:text-[var(--oa-accent)] transition-colors">
            {offer.title}
          </h3>

          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--oa-ink-muted)] truncate max-w-full">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{offer.wilaya}</span>
          </p>
        </div>

        <div className="space-y-3 pt-3 border-t border-[var(--oa-border)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-md bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/15 flex items-center justify-center text-[11px] font-semibold text-[var(--oa-accent)] overflow-hidden shrink-0">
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
              <p className="text-xs font-medium text-[var(--oa-ink-secondary)] truncate flex items-center gap-1">
                <span className="truncate">{offer.artisanName}</span>
                {offer.artisanVerified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
                )}
              </p>
            </div>

            <div className="flex items-center gap-1 text-xs text-[var(--oa-ink-muted)] tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 fill-[var(--oa-gold)] text-[var(--oa-gold)]" />
              <span className="font-semibold text-[var(--oa-ink)]">
                {(offer.artisanRating || 5).toFixed(1)}
              </span>
              <span>({offer.artisanReviewCount || 0})</span>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[15px] font-bold text-[var(--oa-ink)] tabular-nums truncate">
              {priceLabel}
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--oa-accent)] group-hover:translate-x-0.5 transition-transform shrink-0 whitespace-nowrap">
              <span>{t("oa.offer.consult", "Consulter")}</span>
              <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
