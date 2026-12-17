import React from 'react';
import { SlidersHorizontal, X, LocateFixed, Loader2, Search, MapPin, Home, Banknote } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListingType, PropertyType } from '../../types/realEstate';
import { LocationSearchResult, searchAlgerianLocations } from '../../data/algerianCommunesDatabase';
import { ALGERIA_WILAYAS } from '../../constants/wilayas';

interface OlmaImmoSearchBarProps {
  listingType?: ListingType;
  propertyType?: PropertyType;
  maxPrice?: number;
  whereTerm: string;
  isLocating: boolean;
  activeFilterCount: number;
  onListingTypeChange: (type?: ListingType) => void;
  onPropertyTypeChange: (type?: PropertyType) => void;
  onMaxPriceChange: (maxPrice?: number) => void;
  onWhereChange: (val: string) => void;
  onWhereClear: () => void;
  onQuickLocate: () => void;
  onOpenFilters: () => void;
  onSubmit: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onWhereFocus: (results: LocationSearchResult[]) => void;
}

const TRANSACTION_TABS: Array<{ id: ListingType | 'all'; key: string; fallback: string }> = [
  { id: 'all', key: 'immo_tx_all', fallback: 'Tout' },
  { id: 'sale', key: 'immo_tx_buy', fallback: 'Acheter' },
  { id: 'rent_long', key: 'immo_tx_rent', fallback: 'Louer' },
  { id: 'rent_short', key: 'immo_tx_stays', fallback: 'Séjours' },
];

const PROPERTY_TYPE_OPTIONS: Array<{ value: '' | PropertyType; key: string; fallback: string }> = [
  { value: '', key: 'immo_type_all', fallback: 'Tous les biens' },
  { value: 'apartment', key: 'immo_type_apartment', fallback: 'Appartement' },
  { value: 'villa', key: 'immo_type_villa', fallback: 'Villa' },
  { value: 'house', key: 'immo_type_house', fallback: 'Maison' },
  { value: 'studio', key: 'immo_type_studio', fallback: 'Studio' },
  { value: 'land', key: 'immo_type_land', fallback: 'Terrain' },
  { value: 'commercial', key: 'immo_type_commercial', fallback: 'Local commercial' },
  { value: 'office', key: 'immo_type_office', fallback: 'Bureau' },
  { value: 'building', key: 'immo_type_building', fallback: 'Immeuble' },
];

export const OlmaImmoSearchBar: React.FC<OlmaImmoSearchBarProps> = ({
  listingType,
  propertyType,
  maxPrice,
  whereTerm,
  isLocating,
  activeFilterCount,
  onListingTypeChange,
  onPropertyTypeChange,
  onMaxPriceChange,
  onWhereChange,
  onWhereClear,
  onQuickLocate,
  onOpenFilters,
  onSubmit,
  onKeyDown,
  onWhereFocus,
}) => {
  const { t } = useTranslation();
  const isRentMode = listingType === 'rent_long' || listingType === 'rent_short';
  const currency = t('immo_currency_dzd', 'DZD');
  const budgetOptions = isRentMode
    ? [
        { value: '', label: t('immo_search_budget_max', 'Budget max') },
        { value: '50000', label: `≤ 50 000 ${currency}` },
        { value: '100000', label: `≤ 100 000 ${currency}` },
        { value: '200000', label: `≤ 200 000 ${currency}` },
        { value: '400000', label: `≤ 400 000 ${currency}` },
      ]
    : [
        { value: '', label: t('immo_search_budget_max', 'Budget max') },
        { value: '15000000', label: `≤ 15 M ${currency}` },
        { value: '30000000', label: `≤ 30 M ${currency}` },
        { value: '50000000', label: `≤ 50 M ${currency}` },
        { value: '100000000', label: `≤ 100 M ${currency}` },
      ];
  const activeTab: ListingType | 'all' = listingType || 'all';

  return (
    <div className="w-full">
      <div
        role="tablist"
        aria-label={t('immo_transaction_type', 'Type de transaction')}
        className="inline-flex items-center bg-[#FAF9F6]/95 backdrop-blur-sm rounded-t-2xl border border-b-0 border-[#E6E2DB] p-1 gap-0.5"
      >
        {TRANSACTION_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => onListingTypeChange(tab.id === 'all' ? undefined : tab.id)}
              className={`px-4 sm:px-5 py-2 rounded-xl text-[13px] sm:text-[14px] font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173F4F] ${
                isSelected
                  ? 'bg-[#173F4F] text-white'
                  : 'text-[#536067] hover:text-[#173F4F] hover:bg-[#F1EEE8]'
              }`}
            >
              {t(tab.key, tab.fallback)}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="bg-white rounded-2xl rounded-ss-none border border-[#E6E2DB] shadow-[0_16px_36px_-8px_rgba(23,63,79,0.18)] p-2.5 sm:p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center"
      >
        <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E6E2DB] focus-within:border-[#173F4F] transition-colors duration-150 min-h-[48px]">
          <MapPin className="w-4 h-4 text-[#557786] shrink-0" aria-hidden="true" />
          <input
            type="text"
            placeholder={t('immo_search_subtitle_default', 'Wilaya, commune...')}
            list="hero-algeria-wilayas"
            value={whereTerm}
            onChange={(e) => onWhereChange(e.target.value)}
            onFocus={() => {
              if (whereTerm.trim().length >= 2) {
                const results = searchAlgerianLocations(whereTerm.trim(), 8);
                onWhereFocus(results);
              }
            }}
            onKeyDown={onKeyDown}
            className="w-full text-[14px] font-medium text-[#202A30] placeholder:text-[#68747B] focus:outline-none bg-transparent min-w-0"
            aria-label={t('immo_search_where_title', 'Où cherchez-vous ?')}
          />
          <datalist id="hero-algeria-wilayas">
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>
                {w.code} - {w.name} {w.name_ar ? `(${w.name_ar})` : ''}
              </option>
            ))}
          </datalist>

          {whereTerm ? (
            <button
              type="button"
              onClick={onWhereClear}
              className="p-1 text-[#68747B] hover:text-[#202A30] rounded-full cursor-pointer shrink-0 transition-colors duration-150"
              title={t('immo_search_clear_location', 'Effacer la localisation')}
              aria-label={t('immo_search_clear_location', 'Effacer la localisation')}
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onQuickLocate}
              disabled={isLocating}
              className="p-1 text-[#557786] hover:text-[#173F4F] rounded-full cursor-pointer shrink-0 transition-colors duration-150"
              title={t('immo_search_detect_location', 'Détecter ma position en Algérie')}
              aria-label={t('immo_search_detect_location', 'Détecter ma position en Algérie')}
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#173F4F]" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        <div className="sm:col-span-1 lg:col-span-3 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E6E2DB] focus-within:border-[#173F4F] transition-colors duration-150 min-h-[48px]">
          <Home className="w-4 h-4 text-[#557786] shrink-0" aria-hidden="true" />
          <select
            aria-label={t('immo_filter_property_type', 'Type de bien')}
            value={propertyType || ''}
            onChange={(e) =>
              onPropertyTypeChange((e.target.value || undefined) as PropertyType | undefined)
            }
            className="w-full bg-transparent text-[14px] font-medium text-[#202A30] focus:outline-none cursor-pointer min-w-0"
          >
            {PROPERTY_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {t(opt.key, opt.fallback)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-1 lg:col-span-2 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E6E2DB] focus-within:border-[#173F4F] transition-colors duration-150 min-h-[48px]">
          <Banknote className="w-4 h-4 text-[#557786] shrink-0" aria-hidden="true" />
          <select
            aria-label={t('immo_search_budget_max', 'Budget max')}
            value={maxPrice ? String(maxPrice) : ''}
            onChange={(e) =>
              onMaxPriceChange(e.target.value ? Number(e.target.value) : undefined)
            }
            className="w-full bg-transparent text-[14px] font-medium text-[#202A30] tabular-nums focus:outline-none cursor-pointer min-w-0"
          >
            {budgetOptions.map((opt) => (
              <option key={opt.value || 'any'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-[48px] rounded-xl border border-[#E6E2DB] bg-white hover:bg-[#F1EEE8] text-[#202A30] text-[13px] font-semibold transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173F4F]"
            title={t('immo_search_open_filters', 'Ouvrir les filtres')}
            aria-label={t('immo_search_open_filters', 'Ouvrir les filtres')}
          >
            <SlidersHorizontal className="w-4 h-4 text-[#557786]" />
            <span>{t('immo_search_filters_label', 'Filtres')}</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-[#F8EFEA] text-[#9A4B31] text-[12px] font-bold tabular-nums inline-flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 h-[48px] rounded-xl bg-[#173F4F] hover:bg-[#0F2D39] text-white text-[14px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173F4F] focus-visible:ring-offset-2"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>{t('immo_search_btn', 'Rechercher')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
