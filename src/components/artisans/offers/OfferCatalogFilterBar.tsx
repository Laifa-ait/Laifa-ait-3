import React from "react";
import { useTranslation } from "react-i18next";
import { ArtisanOfferPricingType } from "../../../types/artisanOffers";
import { ARTISAN_UI } from "../design/artisanTheme";

export type OfferSortOption = "relevance" | "rating" | "price_asc" | "price_desc" | "recent";

interface OfferCatalogFilterBarProps {
  availableOnly?: boolean;
  minRating?: number;
  pricingFilter: ArtisanOfferPricingType | "";
  offerSort: OfferSortOption;
  onToggleAvailable: () => void;
  onToggleTopRated: () => void;
  onPricingChange: (val: ArtisanOfferPricingType | "") => void;
  onSortChange: (val: OfferSortOption) => void;
}

export const OfferCatalogFilterBar: React.FC<OfferCatalogFilterBarProps> = ({
  availableOnly,
  minRating,
  pricingFilter,
  offerSort,
  onToggleAvailable,
  onToggleTopRated,
  onPricingChange,
  onSortChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center sm:justify-between gap-2 overflow-x-auto no-scrollbar pb-0.5">
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleAvailable}
          className={`${ARTISAN_UI.filterControl} ${
            availableOnly ? ARTISAN_UI.filterActive : ARTISAN_UI.filterIdle
          }`}
        >
          {t("oa.catalog.available_chip", "Disponibles")}
        </button>

        <button
          type="button"
          onClick={onToggleTopRated}
          className={`${ARTISAN_UI.filterControl} ${
            minRating && minRating >= 4.5 ? ARTISAN_UI.filterActive : ARTISAN_UI.filterIdle
          }`}
        >
          {t("oa.catalog.rating_chip", "Note 4.5+")}
        </button>

        <select
          aria-label={t("oa.catalog.pricing_aria", "Tarif")}
          value={pricingFilter}
          onChange={(e) => onPricingChange(e.target.value as ArtisanOfferPricingType | "")}
          className={`${ARTISAN_UI.filterControl} ${
            pricingFilter ? ARTISAN_UI.filterActive : ARTISAN_UI.filterIdle
          }`}
        >
          <option value="">{t("oa.catalog.pricing_all", "Tarifs")}</option>
          <option value="forfait">{t("oa.offer.fixed_price", "Forfait")}</option>
          <option value="a_partir_de">{t("oa.offer.from_price", "À partir de")}</option>
          <option value="au_m2">{t("oa.catalog.pricing_m2", "Au m²")}</option>
          <option value="sur_devis">{t("oa.offer.on_quote", "Sur devis")}</option>
        </select>
      </div>

      <select
        aria-label={t("oa.catalog.sort_aria", "Trier")}
        value={offerSort}
        onChange={(e) => onSortChange(e.target.value as OfferSortOption)}
        className={`${ARTISAN_UI.filterControl} ${ARTISAN_UI.filterIdle}`}
      >
        <option value="relevance">{t("oa.catalog.sort_relevance", "Pertinence")}</option>
        <option value="rating">{t("oa.catalog.sort_rating", "Mieux notés")}</option>
        <option value="price_asc">{t("oa.catalog.sort_price_asc", "Prix croissant")}</option>
        <option value="price_desc">{t("oa.catalog.sort_price_desc", "Prix décroissant")}</option>
        <option value="recent">{t("oa.catalog.sort_recent", "Plus récentes")}</option>
      </select>
    </div>
  );
};
