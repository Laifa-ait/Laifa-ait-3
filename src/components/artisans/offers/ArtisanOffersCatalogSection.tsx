import React from "react";
import { Link } from "react-router-dom";
import { RotateCcw, Search, SlidersHorizontal, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanOffer } from "../../../types/artisanOffers";
import { ArtisanInFeedBannerAd } from "../../../types/artisanAds";
import { ArtisanOfferCard } from "./ArtisanOfferCard";
import { ArtisanNativeBannerAd } from "../ads/ArtisanNativeBannerAd";
import { ARTISAN_UI } from "../design/artisanTheme";

interface ArtisanOffersCatalogSectionProps {
  loading: boolean;
  isUpdating?: boolean;
  error?: string | null;
  offers: ArtisanOffer[];
  wilaya?: string;
  activeTradeName?: string;
  boostedArtisanIds: Record<string, unknown>;
  nativeBanner: ArtisanInFeedBannerAd | null;
  onResetFilters: () => void;
  onRetry?: () => void;
  hideHeader?: boolean;
}

export const ArtisanOffersCatalogSection: React.FC<ArtisanOffersCatalogSectionProps> = ({
  loading, isUpdating = false, error, offers, wilaya, activeTradeName,
  boostedArtisanIds, nativeBanner, onResetFilters, onRetry, hideHeader = false,
}) => {
  const { t } = useTranslation();
  const headingTitle = activeTradeName
    ? `${activeTradeName}${wilaya ? ` · ${wilaya}` : ""}`
    : wilaya
    ? `${t("oa.home.services_in", "Prestations ·")} ${wilaya}`
    : t("oa.home.services_available", "Prestations disponibles");

  const countText =
    offers.length === 1
      ? `1 ${t("oa.home.service_one", "prestation")}`
      : `${offers.length} ${t("oa.home.service_other", "prestations")}`;

  return (
    <section aria-label={t("oa.catalog.eyebrow", "Catalogue des prestations")} className="space-y-5">
      {!hideHeader && (
        <div className="flex items-baseline justify-between gap-2">
          <h2 className={ARTISAN_UI.sectionHeading}>{headingTitle}</h2>
          <span className="text-xs text-[var(--oa-ink-muted)] tabular-nums">
            {loading ? t("oa.catalog.loading", "Chargement...") : countText}
          </span>
        </div>
      )}

      {error ? (
        <div className={`${ARTISAN_UI.subtlePanel} p-8 text-center space-y-3`}>
          <p className="text-sm font-semibold text-[var(--oa-ink)]">{error}</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t("oa.catalog.retry", "Réessayer")}</span>
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-[var(--oa-surface-subtle)]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-1/3 bg-[var(--oa-surface-subtle)] rounded" />
                <div className="h-4 w-4/5 bg-[var(--oa-surface-subtle)] rounded" />
                <div className="h-3 w-1/2 bg-[var(--oa-surface-subtle)] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : offers.length === 0 ? (
        <div className={`${ARTISAN_UI.subtlePanel} py-12 px-6 text-center space-y-4`}>
          <div className="w-11 h-11 rounded-lg bg-[var(--oa-surface-subtle)] text-[var(--oa-ink)] flex items-center justify-center mx-auto">
            <Search className="w-4.5 h-4.5 stroke-[1.7]" />
          </div>

          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
              {t("oa.catalog.empty_title", "Aucune prestation ne correspond à ces critères")}
            </h3>
            <p className="text-xs sm:text-[13.5px] text-[var(--oa-ink-muted)] max-w-md mx-auto leading-relaxed">
              {t(
                "oa.catalog.empty_desc",
                "Élargissez la wilaya ou le métier, ou publiez votre besoin pour que les artisans vous contactent."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button type="button" onClick={onResetFilters} className={`${ARTISAN_UI.secondaryBtn} h-10 px-4 text-xs`}>
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t("oa.catalog.reset_filters", "Réinitialiser les filtres")}</span>
            </button>
            <Link to="/artisans/annonces" className={`${ARTISAN_UI.primaryBtn} h-10 px-4 text-xs`}>
              <span>{t("oa.search.post_need_btn", "Publier un besoin travaux")}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      ) : (
        <div className={`space-y-6 transition-opacity duration-150 ${isUpdating ? "opacity-65" : "opacity-100"}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {offers.slice(0, 3).map((offer) => (
              <ArtisanOfferCard
                key={offer.id}
                offer={offer}
                isBoosted={Boolean(boostedArtisanIds[offer.artisanId])}
              />
            ))}
          </div>

          {nativeBanner && <ArtisanNativeBannerAd banner={nativeBanner} />}

          {offers.length > 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {offers.slice(3).map((offer) => (
                <ArtisanOfferCard
                  key={offer.id}
                  offer={offer}
                  isBoosted={Boolean(boostedArtisanIds[offer.artisanId])}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
