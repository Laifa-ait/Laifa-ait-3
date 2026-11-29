import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArtisanTrade } from "../../../types/artisan";
import { OlmaArtisanSearchBar } from "./OlmaArtisanSearchBar";
import { OlmaArtisanHeroVisual } from "./OlmaArtisanHeroVisual";
import { HeroCraftGuaranteesBar } from "./OlmaArtisanHeroLedger";
import { ArtisanInstantSearchPopup } from "./ArtisanInstantSearchPopup";
import { OlmaArtisanFilterModal, ArtisanFilterOptions } from "../filters/OlmaArtisanFilterModal";
import { LocationSuggestionsPopup } from "../../OlmaImmo/LocationSuggestionsPopup";
import { useOlmaArtisanHeroSearch } from "../../../hooks/useOlmaArtisanHeroSearch";
import { ARTISAN_UI } from "../design/artisanTheme";

interface OlmaArtisanHeroProps {
  trades: ArtisanTrade[];
  filters: ArtisanFilterOptions;
  onFilterChange: (newFilters: ArtisanFilterOptions) => void;
  onSearchSubmit: () => void;
}

export const OlmaArtisanHero: React.FC<OlmaArtisanHeroProps> = ({
  trades,
  filters,
  onFilterChange,
  onSearchSubmit,
}) => {
  const { t } = useTranslation();
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const heroSearch = useOlmaArtisanHeroSearch({
    filters,
    onFilterChange,
    onSearchSubmit,
  });

  const activeFiltersCount = [
    filters.tradeId,
    filters.wilaya,
    filters.availableOnly ? "1" : "",
    filters.minRating ? String(filters.minRating) : "",
  ].filter(Boolean).length;

  return (
    <section className="relative w-full bg-[#1E242B] text-[#F5F6F7] pt-8 pb-7 sm:pt-11 sm:pb-9 lg:pt-14 lg:pb-11 border-b border-white/10 z-30">
      <div className={ARTISAN_UI.container}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-3.5">
              <p className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#F5F6F7]/85">
                <span aria-hidden="true" className="w-6 h-[2.5px] bg-[#F2A900] shrink-0" />
                <span>{t("oa.hero.eyebrow", "Artisans vérifiés · 69 wilayas d'Algérie")}</span>
              </p>

              <h1 className="font-display text-[clamp(2rem,4vw,3.35rem)] font-bold text-[#F5F6F7] tracking-[-0.03em] leading-[1.06] text-balance max-w-2xl">
                {t("oa.hero.title_start", "Trouvez ")}
                <span className="text-[#F2A900]">{t("oa.hero.title_highlight", "le bon artisan")}</span>
                {t("oa.hero.title_end", " près de chez vous.")}
              </h1>

              <p className="text-[14.5px] sm:text-[15.5px] text-[#F5F6F7]/75 leading-relaxed max-w-xl">
                {t(
                  "oa.hero.subtitle",
                  "Plomberie, électricité, climatisation, menuiserie ou rénovation : explorez les prestations disponibles dans votre wilaya et recevez un devis chiffré en direct."
                )}
              </p>
            </div>

            <div className="relative max-w-2xl" ref={heroSearch.containerRef}>
              <OlmaArtisanSearchBar
                whatTerm={heroSearch.whatTerm}
                whereTerm={heroSearch.whereTerm}
                isLocating={heroSearch.isLocating}
                isSearching={heroSearch.isSearching}
                isInstantOpen={heroSearch.isInstantOpen && heroSearch.whatTerm.trim().length >= 1}
                activeFiltersCount={activeFiltersCount}
                onWhatChange={heroSearch.handleWhatChange}
                onWhatFocus={() => {
                  heroSearch.setIsSuggestionsOpen(false);
                  if (heroSearch.whatTerm.trim().length >= 1) heroSearch.setIsInstantOpen(true);
                }}
                onWhatClear={() => {
                  heroSearch.setWhatTerm("");
                  heroSearch.setIsInstantOpen(false);
                  onFilterChange({ ...filters, q: undefined });
                }}
                onWhereChange={heroSearch.handleWhereChange}
                onWhereClear={() => {
                  heroSearch.setWhereTerm("");
                  heroSearch.setSuggestions([]);
                  heroSearch.setIsSuggestionsOpen(false);
                  onFilterChange({ ...filters, wilaya: undefined, commune: undefined });
                }}
                onQuickLocate={heroSearch.handleQuickLocate}
                onOpenFilters={() => setIsFilterModalOpen(true)}
                onSubmit={heroSearch.handleSubmitSearch}
                onWhatKeyDown={heroSearch.handleWhatKeyDown}
                onKeyDown={(e) => {
                  if (e.key === "Enter") heroSearch.handleSubmitSearch();
                }}
                onWhereFocus={(results) => {
                  heroSearch.setIsInstantOpen(false);
                  heroSearch.setSuggestions(results);
                  heroSearch.setIsSuggestionsOpen(results.length > 0);
                }}
              />

              {heroSearch.isInstantOpen && heroSearch.whatTerm.trim().length >= 1 && (
                <ArtisanInstantSearchPopup
                  query={heroSearch.whatTerm}
                  result={heroSearch.instantResult}
                  isLoading={heroSearch.isSearching}
                  activeIndex={heroSearch.activeIndex}
                  wilaya={filters.wilaya}
                  onHoverIndex={heroSearch.setActiveIndex}
                  onSelectTrade={heroSearch.handleSelectTrade}
                  onSelectOffer={heroSearch.handleSelectOffer}
                  onSelectArtisan={heroSearch.handleSelectArtisan}
                  onViewAll={heroSearch.handleSubmitSearch}
                />
              )}

              {heroSearch.isSuggestionsOpen && (
                <LocationSuggestionsPopup
                  suggestions={heroSearch.suggestions}
                  onSelect={heroSearch.handleSelectSuggestion}
                />
              )}
            </div>
          </div>

          <OlmaArtisanHeroVisual />
        </div>

        <HeroCraftGuaranteesBar />

        <OlmaArtisanFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          trades={trades}
          filters={filters}
          onApplyFilters={(newFilters) => {
            onFilterChange(newFilters);
            setTimeout(() => onSearchSubmit(), 50);
          }}
          onResetFilters={() => {
            onFilterChange({});
            heroSearch.resetInputs();
            setTimeout(() => onSearchSubmit(), 50);
          }}
        />
      </div>
    </section>
  );
};
