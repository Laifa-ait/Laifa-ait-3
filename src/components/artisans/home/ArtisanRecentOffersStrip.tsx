import React from "react";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanOffer } from "../../../types/artisanOffers";
import { ArtisanOfferCard } from "../offers/ArtisanOfferCard";
import { ARTISAN_UI } from "../design/artisanTheme";

interface ArtisanRecentOffersStripProps {
  offers: ArtisanOffer[];
  boostedArtisanIds: Record<string, unknown>;
}

export const ArtisanRecentOffersStrip: React.FC<ArtisanRecentOffersStripProps> = React.memo(
  ({ offers, boostedArtisanIds }) => {
    const { t } = useTranslation();
    if (offers.length === 0) return null;

    return (
      <section aria-label={t("oa.home.recent_offers", "Offres récentes")} className="space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <h2 className={ARTISAN_UI.sectionHeading}>
            {t("oa.home.recent_offers", "Offres récentes")}
          </h2>
          <a href="#catalogue-offres" className={ARTISAN_UI.sectionLink}>
            <span>{t("oa.home.see_all", "Voir tout")}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {offers.slice(0, 3).map((offer) => (
            <ArtisanOfferCard
              key={`recent-${offer.id}`}
              offer={offer}
              isBoosted={Boolean(boostedArtisanIds[offer.artisanId])}
            />
          ))}
        </div>
      </section>
    );
  }
);

ArtisanRecentOffersStrip.displayName = "ArtisanRecentOffersStrip";
