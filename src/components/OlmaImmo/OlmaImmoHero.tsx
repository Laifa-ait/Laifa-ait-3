import React, { Suspense } from 'react';
import { Search, SlidersHorizontal, LocateFixed, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListingType } from '../../types/realEstate';
import { FilterState } from './SearchFilters';
import { LocationSuggestionsPopup } from './LocationSuggestionsPopup';
import { useOlmaImmoHeroSearch } from '../../hooks/useOlmaImmoHeroSearch';
import { ALGERIA_WILAYAS } from '../../constants/wilayas';

const OlmaImmoFilterModal = React.lazy(() =>
  import('./filters/OlmaImmoFilterModal').then((m) => ({ default: m.OlmaImmoFilterModal }))
);

interface OlmaImmoHeroProps {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
  onSearchSubmit: () => void;
}

const TRANSACTION_CHIPS: Array<{ id: ListingType | 'all'; key: string; fallback: string }> = [
  { id: 'all', key: 'immo_tx_all', fallback: 'Tout' },
  { id: 'sale', key: 'immo_tx_buy', fallback: 'Acheter' },
  { id: 'rent_long', key: 'immo_tx_rent', fallback: 'Louer' },
  { id: 'rent_short', key: 'immo_tx_stays', fallback: 'Séjours' },
];

export const OlmaImmoHero: React.FC<OlmaImmoHeroProps> = ({
  filters,
  onFilterChange,
  onSearchSubmit,
}) => {
  const { t } = useTranslation();
  const {
    isFilterModalOpen,
    setIsFilterModalOpen,
    isLocating,
    whereTerm,
    setWhereTerm,
    suggestions,
    isSuggestionsOpen,
    suggestionsContainerRef,
    activeFilterCount,
    handleWhereChange,
    handleWhereClear,
    handleWhereFocus,
    handleSelectSuggestion,
    handleQuickLocate,
    handleSearchExecution,
    handleKeyDown,
  } = useOlmaImmoHeroSearch({ filters, onFilterChange, onSearchSubmit });

  const activeTransaction: ListingType | 'all' = filters.listingType || 'all';
  const totalFilterBadge =
    activeFilterCount + (filters.maxPrice ? 1 : 0) + (filters.propertyType ? 1 : 0);

  return (
    <section
      aria-label={t('immo_search_where_title', 'Recherche immobilière Olma Immo')}
      className="w-full bg-[#F7F9FC] pt-2 pb-2 sm:pt-3.5 sm:pb-2.5 z-30 relative"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6" ref={suggestionsContainerRef}>
        <h1 className="sr-only">Olma Immo — {t('immo_search_where_title', 'Où cherchez-vous ?')}</h1>

        {/* Pilule de recherche creusée Soft-UI + bouton Filtres circulaire double anneau */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchExecution();
          }}
          className="flex items-center gap-3"
        >
          <div className="olma-soft-search flex-1 min-w-0 flex items-center gap-3 h-[56px] px-4 rounded-full transition-[border-color,box-shadow] duration-150">
            <button
              type="submit"
              aria-label={t('immo_search_btn', 'Rechercher')}
              className="text-[#0B1A33] hover:text-[#1565F6] shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none"
            >
              <Search className="w-[21px] h-[21px] stroke-[1.8]" />
            </button>

            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <input
                type="text"
                placeholder={t('immo_search_where_title', 'Où cherchez-vous ?')}
                list="hero-algeria-wilayas"
                value={whereTerm}
                onChange={(e) => handleWhereChange(e.target.value)}
                onFocus={() => handleWhereFocus()}
                onKeyDown={handleKeyDown}
                className="w-full text-[15px] font-bold text-[#0B1A33] placeholder:text-[#0B1A33] placeholder:font-bold focus:outline-none bg-transparent leading-tight truncate"
                aria-label={t('immo_search_where_title', 'Où cherchez-vous ?')}
              />
              <span className="text-[12.5px] text-[#52637A] truncate leading-tight mt-0.5">
                {filters.wilaya
                  ? `${filters.wilaya}${
                      filters.maxPrice
                        ? ` · ${filters.maxPrice.toLocaleString('fr-FR')} ${t('immo_currency_dzd', 'DZD')}`
                        : ` · ${t('immo_search_all_budgets', 'Tous budgets')}`
                    }`
                  : t('immo_search_subtitle_default', 'Wilaya, commune...')}
              </span>
              <datalist id="hero-algeria-wilayas">
                {ALGERIA_WILAYAS.map((w) => (
                  <option key={w.code} value={w.name}>
                    {w.code} - {w.name} {w.name_ar ? `(${w.name_ar})` : ''}
                  </option>
                ))}
              </datalist>
            </div>

            {whereTerm ? (
              <button
                type="button"
                onClick={handleWhereClear}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#52637A] hover:bg-white/80 hover:text-[#0B1A33] cursor-pointer shrink-0 transition-colors duration-150"
                aria-label={t('immo_search_clear_location', 'Effacer la localisation')}
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleQuickLocate}
                disabled={isLocating}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#52637A]/80 hover:bg-white/80 hover:text-[#1565F6] cursor-pointer shrink-0 transition-colors duration-150"
                title={t('immo_search_around_me', 'Autour de moi')}
                aria-label={t('immo_search_detect_location', 'Détecter ma position en Algérie')}
              >
                {isLocating ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#1565F6]" />
                ) : (
                  <LocateFixed className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Bouton circulaire Filtres double anneau Soft-UI avec icône bleu cobalt */}
          <button
            type="button"
            onClick={() => setIsFilterModalOpen(true)}
            aria-label={t('immo_search_open_filters', 'Ouvrir les filtres')}
            className="relative w-[54px] h-[54px] rounded-full bg-white border border-white/95 shadow-[0_10px_24px_-6px_rgba(13,43,91,0.14),0_2px_6px_rgba(13,43,91,0.05)] flex items-center justify-center shrink-0 cursor-pointer transition-[transform,box-shadow] duration-150 hover:shadow-[0_12px_26px_-6px_rgba(21,101,246,0.22)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
          >
            <span className="w-[42px] h-[42px] rounded-full bg-[#F2F6FC] border border-white shadow-[inset_0_1px_3px_rgba(13,43,91,0.06)] flex items-center justify-center">
              <SlidersHorizontal className="w-[19px] h-[19px] text-[#1565F6] stroke-[2]" />
            </span>
            {totalFilterBadge > 0 && (
              <span className="absolute -top-0.5 -end-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#1565F6] text-white text-[10px] font-bold tabular-nums flex items-center justify-center ring-2 ring-[#F7F9FC]">
                {totalFilterBadge}
              </span>
            )}
          </button>
        </form>

        {/* 4 pilules de transaction tactiles : Tout (creusée active), Acheter, Louer, Séjours */}
        <div
          role="tablist"
          aria-label={t('immo_transaction_type', 'Type de transaction')}
          className="mt-3.5 grid grid-cols-4 gap-2 sm:flex sm:items-center sm:gap-2.5"
        >
          {TRANSACTION_CHIPS.map((tab) => {
            const isSelected = activeTransaction === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() =>
                  onFilterChange({
                    ...filters,
                    listingType: tab.id === 'all' ? undefined : tab.id,
                    maxPrice: undefined,
                  })
                }
                className={`h-[38px] sm:h-[40px] sm:px-5 rounded-full text-[13.5px] whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-150 active:scale-[0.97] cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
                  isSelected
                    ? 'olma-soft-active-pill text-[#0B1A33] font-bold'
                    : 'olma-soft-raised text-[#0B1A33] font-semibold hover:bg-[#F4F8FE]'
                }`}
              >
                {t(tab.key, tab.fallback)}
              </button>
            );
          })}
        </div>

        {isSuggestionsOpen && (
          <div className="relative">
            <LocationSuggestionsPopup
              suggestions={suggestions}
              onSelect={handleSelectSuggestion}
            />
          </div>
        )}

        {isFilterModalOpen && (
          <Suspense fallback={null}>
            <OlmaImmoFilterModal
              isOpen={isFilterModalOpen}
              onClose={() => setIsFilterModalOpen(false)}
              filters={filters}
              onApplyFilters={(newFilters) => {
                onFilterChange(newFilters);
                setTimeout(() => onSearchSubmit(), 50);
              }}
              onResetFilters={() => {
                onFilterChange({ sort: 'recent' });
                setWhereTerm('');
                setTimeout(() => onSearchSubmit(), 50);
              }}
            />
          </Suspense>
        )}
      </div>
    </section>
  );
};
