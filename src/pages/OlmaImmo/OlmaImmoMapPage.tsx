import React, { Suspense, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { OlmaImmoShell } from '../../components/OlmaImmo/OlmaImmoShell';
import { PropertyMapDeck } from '../../components/OlmaImmo/PropertyMapDeck';
import { ActiveFilterPills } from '../../components/OlmaImmo/filters/ActiveFilterPills';
import { OlmaImmoFilterModal } from '../../components/OlmaImmo/filters/OlmaImmoFilterModal';
import { useOlmaImmoProperties } from '../../hooks/useOlmaImmoProperties';
import { ListingType } from '../../types/realEstate';

const InteractiveMap = React.lazy(() =>
  import('../../components/OlmaImmo/InteractiveMap').then((m) => ({ default: m.InteractiveMap }))
);

interface TransactionPill {
  id: ListingType | 'all';
  labelKey: string;
  fallback: string;
}

const TRANSACTION_PILLS: TransactionPill[] = [
  { id: 'all', labelKey: 'immo_tx_all', fallback: 'Tout' },
  { id: 'sale', labelKey: 'immo_tx_buy', fallback: 'Acheter' },
  { id: 'rent_long', labelKey: 'immo_tx_rent', fallback: 'Louer' },
  { id: 'rent_short', labelKey: 'immo_tx_stays', fallback: 'Séjours' },
];

export const OlmaImmoMapPage: React.FC = () => {
  const { t } = useTranslation();
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [showBottomDeck, setShowBottomDeck] = useState(true);

  const {
    filters,
    setFilters,
    removeFilter,
    displayedProperties,
    mapResults,
    selectedPropertyId,
    isLoading,
    isSearchingMap,
    handleSelectProperty,
    setMapBounds,
    resetAllFilters,
  } = useOlmaImmoProperties({ initialViewMode: 'map' });

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.listingType) count += 1;
    if (filters.propertyType) count += 1;
    if (filters.wilaya) count += 1;
    if (filters.commune) count += 1;
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) count += 1;
    if (filters.minRooms !== undefined) count += 1;
    if (filters.minArea !== undefined) count += 1;
    if (filters.hasActeNotarie) count += 1;
    if (filters.hasLivretFoncier) count += 1;
    if (filters.legalPaperType) count += 1;
    return count;
  }, [filters]);

  const handleTransactionChange = (tx: ListingType | 'all') => {
    setFilters({
      ...filters,
      listingType: tx === 'all' ? undefined : tx,
    });
  };

  const mapProperties = mapResults.length > 0 ? mapResults : displayedProperties;
  const totalCount = displayedProperties.length;

  return (
    <OlmaImmoShell fullWidth className="bg-[#F7F9FC] flex flex-col">
      <section
        aria-label={t('immo_map_page_title', 'Carte interactive Olma Immo')}
        className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3 pb-4 flex-1 flex flex-col gap-2.5"
      >
        {/* Compact Soft-UI Map Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {TRANSACTION_PILLS.map((pill) => {
              const isSelected =
                (pill.id === 'all' && !filters.listingType) ||
                filters.listingType === pill.id;

              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handleTransactionChange(pill.id)}
                  aria-pressed={isSelected}
                  className={`min-h-[38px] px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
                    isSelected
                      ? 'bg-[#0D2B5B] text-white shadow-[0_6px_16px_-6px_rgba(13,43,91,0.45)]'
                      : 'bg-white text-[#475870] border border-[#DCE5F2] hover:text-[#0D2B5B] hover:bg-[#F4F8FE]'
                  }`}
                >
                  {t(pill.labelKey, pill.fallback)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 ms-auto">
            <span className="text-[12.5px] font-semibold text-[#52637A] tabular-nums whitespace-nowrap">
              {totalCount}{' '}
              {totalCount > 1
                ? t('immo_properties_available', 'biens disponibles')
                : t('immo_property_available', 'bien disponible')}
            </span>

            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              className="olma-soft-raised min-h-[38px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0D2B5B] hover:bg-[#F4F8FE] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#1565F6]" />
              <span>{t('immo_search_filters_label', 'Filtres')}</span>
              {activeFiltersCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#1565F6] text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <ActiveFilterPills
          filters={filters}
          onRemoveFilter={removeFilter}
          onResetAll={resetAllFilters}
        />

        {/* Full Interactive Map Surface */}
        <div className="w-full flex-1 h-[calc(100dvh-205px)] md:h-[calc(100vh-165px)] min-h-[460px] rounded-[24px] overflow-hidden border border-[#DCE5F2] shadow-[0_14px_34px_-10px_rgba(13,43,91,0.12)] relative bg-[#EDF2FA] flex flex-col">
          <div className="absolute top-3 start-3 z-30 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setShowBottomDeck((prev) => !prev)}
              className="min-h-[38px] px-3.5 rounded-full bg-white/95 backdrop-blur-sm text-[#0D2B5B] text-[13px] font-semibold shadow-sm border border-white hover:bg-[#F4F8FE] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              {showBottomDeck ? (
                <>
                  <EyeOff className="w-4 h-4 text-[#52637A]" />
                  <span>{t('immo_map_free', 'Carte libre')}</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 text-[#1565F6]" />
                  <span className="tabular-nums">
                    {t('immo_map_show_previews', 'Afficher aperçus')} ({totalCount})
                  </span>
                </>
              )}
            </button>
          </div>

          {(isSearchingMap || isLoading) && (
            <div className="absolute top-3 end-14 z-30 bg-[#0D2B5B] text-white text-[12.5px] font-medium px-3.5 py-2 rounded-full shadow-md flex items-center gap-2 pointer-events-none">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#60A5FA]" />
              <span>{t('immo_map_searching_area', 'Recherche dans cette zone...')}</span>
            </div>
          )}

          {totalCount === 0 && !isLoading && !isSearchingMap && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-[#0D2B5B] text-white px-4 py-2 rounded-full text-[13px] font-medium shadow-lg flex items-center gap-2.5 pointer-events-auto">
              <span>{t('immo_map_empty_area', 'Aucun bien dans cette zone')}</span>
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-semibold underline text-[#DBEAFE] hover:text-white transition-colors duration-150 cursor-pointer"
              >
                {t('immo_map_reset', 'Réinitialiser')}
              </button>
            </div>
          )}

          <div className="w-full h-full relative">
            <Suspense
              fallback={
                <div className="w-full h-full bg-[#EDF2FA] animate-pulse rounded-[24px]" />
              }
            >
              <InteractiveMap
                properties={mapProperties}
                selectedPropertyId={selectedPropertyId}
                onSelectProperty={handleSelectProperty}
                onBoundsChange={(bbox) => setMapBounds(bbox)}
                showFilters={true}
                showPreviewCard={!showBottomDeck}
                className="w-full h-full"
              />
            </Suspense>
          </div>

          <PropertyMapDeck
            properties={displayedProperties}
            selectedPropertyId={selectedPropertyId}
            onSelectProperty={handleSelectProperty}
            show={showBottomDeck}
          />
        </div>
      </section>

      <OlmaImmoFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={filters}
        onApplyFilters={(nextFilters) => {
          setFilters(nextFilters);
          setIsFilterModalOpen(false);
        }}
        onResetFilters={() => {
          resetAllFilters();
          setIsFilterModalOpen(false);
        }}
      />
    </OlmaImmoShell>
  );
};

export default OlmaImmoMapPage;
