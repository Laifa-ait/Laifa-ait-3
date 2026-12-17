import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { OlmaImmoShell } from '../../components/OlmaImmo/OlmaImmoShell';
import { OlmaImmoHero } from '../../components/OlmaImmo/OlmaImmoHero';
import { OlmaCategoryBar } from '../../components/OlmaImmo/OlmaCategoryBar';
import { OlmaImmoPropertiesSection } from '../../components/OlmaImmo/OlmaImmoPropertiesSection';
import { ActiveFilterPills } from '../../components/OlmaImmo/filters/ActiveFilterPills';
import { PropertyType } from '../../types/realEstate';
import { useOlmaImmoProperties } from '../../hooks/useOlmaImmoProperties';

export const OlmaImmoHome: React.FC = () => {
  const { t } = useTranslation();
  const {
    filters,
    setFilters,
    removeFilter,
    displayedProperties,
    mapResults,
    selectedPropertyId,
    isLoading,
    isSearchingMap,
    viewMode,
    setViewMode,
    cardRefs,
    fetchProperties,
    handleSelectProperty,
    setMapBounds,
    resetAllFilters,
  } = useOlmaImmoProperties();

  const handleCategorySelect = (cat: PropertyType | 'all') => {
    setFilters({
      ...filters,
      propertyType: cat === 'all' ? undefined : cat,
    });
  };

  return (
    <OlmaImmoShell fullWidth className="bg-[#F7F9FC]">
      {/* Bloc de recherche creusé Soft-UI + pilules transaction + tuiles catégories */}
      <OlmaImmoHero
        filters={filters}
        onFilterChange={(newFilters) => setFilters(newFilters)}
        onSearchSubmit={fetchProperties}
      />

      <OlmaCategoryBar
        activeCategory={filters.propertyType || 'all'}
        onCategorySelect={handleCategorySelect}
      />

      {/* Flux direct des annonces & carte interactive dès l'ouverture */}
      <section
        id="olma-immo-listings"
        aria-label={t('immo_section_listings_aria', 'Annonces immobilières Olma Immo')}
        className="w-full pt-2 sm:pt-4 pb-16 bg-[#F7F9FC]"
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <ActiveFilterPills
            filters={filters}
            onRemoveFilter={removeFilter}
            onResetAll={resetAllFilters}
          />

          <OlmaImmoPropertiesSection
            properties={displayedProperties}
            mapResults={mapResults}
            selectedPropertyId={selectedPropertyId}
            onSelectProperty={handleSelectProperty}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            isLoading={isLoading}
            isSearchingMap={isSearchingMap}
            cardRefs={cardRefs}
            onBoundsChange={(bbox) => setMapBounds(bbox)}
            onResetFilters={resetAllFilters}
            filters={filters}
            onFilterChange={(newFilters) => setFilters(newFilters)}
          />
        </div>
      </section>

      {/* Pied de page discret sur desktop uniquement (invisible sur mobile comme une app native) */}
      <footer className="hidden md:block border-t border-[#DCE5F2] bg-[#F7F9FC]">
        <div className="max-w-[1600px] mx-auto px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#52637A]">
          <div className="flex flex-wrap items-center gap-4">
            <span>© {new Date().getFullYear()} Olma Immo · Olmart</span>
            <Link to="/privacy-policy" className="hover:text-[#0D2B5B] transition-colors duration-150">
              {t('immo_footer_privacy', 'Confidentialité')}
            </Link>
            <Link to="/terms-of-service" className="hover:text-[#0D2B5B] transition-colors duration-150">
              {t('immo_footer_terms', 'Conditions')}
            </Link>
            <Link to="/support" className="hover:text-[#0D2B5B] transition-colors duration-150">
              {t('immo_footer_help', 'Aide')}
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/immo/owner" className="hover:text-[#0D2B5B] transition-colors duration-150">
              {t('immo_footer_owner_space', 'Espace propriétaire')}
            </Link>
            <Link
              to="/immo/publish"
              className="font-semibold text-[#1565F6] hover:text-[#0D2B5B] transition-colors duration-150"
            >
              {t('immo_publish_property', 'Publier un bien')}
            </Link>
          </div>
        </div>
      </footer>
    </OlmaImmoShell>
  );
};
