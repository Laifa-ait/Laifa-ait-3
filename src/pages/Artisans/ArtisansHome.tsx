import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { trackArtisanAdEvent } from "../../services/artisanAds.api";
import { ArtisanProfile } from "../../types/artisan";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { OlmaArtisanHero } from "../../components/artisans/hero/OlmaArtisanHero";
import { ArtisanQuickTradeGrid } from "../../components/artisans/home/ArtisanQuickTradeGrid";
import { FeaturedArtisansSection } from "../../components/artisans/home/FeaturedArtisansSection";
import { ArtisanCraftStandards } from "../../components/artisans/home/ArtisanCraftStandards";
import { ArtisanJoinBanner } from "../../components/artisans/home/ArtisanJoinBanner";
import { ArtisanActiveFilterPills } from "../../components/artisans/filters/ArtisanActiveFilterPills";
import { ArtisanSponsoredLsaBlock } from "../../components/artisans/ads/ArtisanSponsoredLsaBlock";
import { ArtisanContextualAdSlot } from "../../components/artisans/ads/ArtisanContextualAdSlot";
import { ArtisanOffersCatalogSection } from "../../components/artisans/offers/ArtisanOffersCatalogSection";
import { OfferCatalogFilterBar } from "../../components/artisans/offers/OfferCatalogFilterBar";
import { QuoteRequestModal } from "../../components/artisans/QuoteRequestModal";
import { ARTISAN_UI } from "../../components/artisans/design/artisanTheme";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";
import { useArtisansHomeData } from "../../hooks/useArtisansHomeData";
import { localizeTradeName } from "../../utils/artisanI18n";

export const ArtisansHome: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [selectedArtisanForQuote, setSelectedArtisanForQuote] = useState<ArtisanProfile | null>(null);
  const {
    trades,
    offers,
    featuredArtisans,
    sponsoredFeed,
    loading,
    isUpdating,
    loadError,
    filters,
    setFilters,
    pricingFilter,
    setPricingFilter,
    offerSort,
    setOfferSort,
    loadCatalogData,
    handleTradeFilter,
    handleRemoveFilter,
    handleResetAllFilters,
  } = useArtisansHomeData();

  const activeTradeObj = trades.find((tr) => tr.id === filters.tradeId);
  const activeTradeLabel = activeTradeObj
    ? localizeTradeName(activeTradeObj.id, activeTradeObj.name, i18n.language)
    : undefined;
  const catalogHeading = filters.q
    ? `${t("oa.home.results_for", "Résultats pour")} « ${filters.q} »${filters.wilaya ? ` · ${filters.wilaya}` : ""}`
    : activeTradeLabel
    ? `${activeTradeLabel}${filters.wilaya ? ` · ${filters.wilaya}` : ""}`
    : filters.wilaya
    ? `${t("oa.home.services_in", "Prestations ·")} ${filters.wilaya}`
    : t("oa.home.services_available", "Prestations disponibles");

  useArtisanSeo({
    title: activeTradeLabel
      ? `${activeTradeLabel}${filters.wilaya ? ` · ${filters.wilaya}` : ""} | Olma Artisans`
      : t("oa.home.seo_title", "Olma Artisans — Artisans vérifiés & devis travaux sur 69 wilayas"),
    description: t(
      "oa.home.seo_desc",
      "Trouvez un artisan vérifié en Algérie (plomberie, électricité, climatisation, menuiserie, peinture). Devis chiffrés gratuits et suivi en direct sur 69 wilayas."
    ),
    canonicalPath: "/artisans",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: catalogHeading,
      description: t(
        "oa.home.seo_desc",
        "Catalogue d'offres de prestations d'artisans vérifiés en Algérie sur Olma Artisans."
      ),
      provider: { "@type": "Organization", name: "Olma Artisans", areaServed: "DZ" },
    },
  });

  const serviceCountLabel =
    offers.length === 1
      ? `1 ${t("oa.home.service_one", "prestation")}`
      : `${offers.length} ${t("oa.home.service_other", "prestations")}`;

  return (
    <OlmaArtisanShell fullWidth activeTab="explorer" showBottomNav={!selectedArtisanForQuote}>
      <OlmaArtisanHero
        trades={trades}
        filters={filters}
        onFilterChange={setFilters}
        onSearchSubmit={loadCatalogData}
      />

      <div className={`${ARTISAN_UI.container} py-10 sm:py-14 space-y-12 sm:space-y-16`}>
        <ArtisanQuickTradeGrid
          trades={trades}
          activeTradeId={filters.tradeId}
          onSelectTradeFilter={handleTradeFilter}
        />

        <ArtisanSponsoredLsaBlock
          items={sponsoredFeed.lsaArtisans}
          onRequestQuote={(artisan, campaignId) => {
            trackArtisanAdEvent(campaignId, "lead");
            setSelectedArtisanForQuote(artisan);
          }}
        />

        <div id="catalogue-offres" className="space-y-5 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <h2 className={ARTISAN_UI.sectionHeading}>{catalogHeading}</h2>
              <p className={ARTISAN_UI.sectionSubtitle}>
                {t("oa.home.catalog_subtitle", "Tarifs indicatifs transparents et demande de devis gratuite en direct.")}
              </p>
            </div>
            {!loading && (
              <span className="text-xs font-medium text-[var(--oa-ink-muted)] tabular-nums">
                {isUpdating ? t("oa.home.refreshing", "Actualisation...") : serviceCountLabel}
              </span>
            )}
          </div>

          <OfferCatalogFilterBar
            availableOnly={filters.availableOnly}
            minRating={filters.minRating}
            pricingFilter={pricingFilter}
            offerSort={offerSort}
            onToggleAvailable={() => setFilters((prev) => ({ ...prev, availableOnly: !prev.availableOnly }))}
            onToggleTopRated={() =>
              setFilters((prev) => ({
                ...prev,
                minRating: prev.minRating && prev.minRating >= 4.5 ? undefined : 4.5,
              }))
            }
            onPricingChange={setPricingFilter}
            onSortChange={setOfferSort}
          />

          <ArtisanActiveFilterPills
            filters={filters}
            trades={trades}
            onRemoveFilter={handleRemoveFilter}
            onResetAll={handleResetAllFilters}
          />

          <ArtisanOffersCatalogSection
            hideHeader
            loading={loading}
            isUpdating={isUpdating}
            error={loadError}
            offers={offers}
            wilaya={filters.wilaya}
            activeTradeName={activeTradeLabel}
            boostedArtisanIds={sponsoredFeed.boostedArtisanIds}
            nativeBanner={sponsoredFeed.inFeedBanners[0] || null}
            onResetFilters={handleResetAllFilters}
            onRetry={loadCatalogData}
          />
        </div>

        <FeaturedArtisansSection
          artisans={featuredArtisans}
          loading={loading}
          onRequestQuote={setSelectedArtisanForQuote}
        />

        <ArtisanCraftStandards />

        <ArtisanJoinBanner />

        <ArtisanContextualAdSlot
          ads={sponsoredFeed.contextualAds}
          activeTradeLabel={activeTradeLabel}
        />
      </div>

      <QuoteRequestModal
        artisan={selectedArtisanForQuote}
        isOpen={Boolean(selectedArtisanForQuote)}
        onClose={() => setSelectedArtisanForQuote(null)}
      />
    </OlmaArtisanShell>
  );
};

export default ArtisansHome;
