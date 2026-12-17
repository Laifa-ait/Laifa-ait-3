import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Columns2,
  LayoutGrid,
  Map as MapIcon,
  ArrowUpDown,
} from 'lucide-react';
import { FilterState } from './SearchFilters';

export type DesktopSplitRatio = 'balanced' | 'focus-list' | 'focus-map';

export interface OlmaDesktopToolbarProps {
  propertiesCount: number;
  activeView: 'split' | 'grid' | 'map';
  onViewChange: (mode: 'split' | 'grid' | 'map') => void;
  splitRatio?: DesktopSplitRatio;
  onSplitRatioChange?: (ratio: DesktopSplitRatio) => void;
  filters?: FilterState;
  onFilterChange?: (filters: FilterState) => void;
}

export const OlmaDesktopToolbar: React.FC<OlmaDesktopToolbarProps> = ({
  propertiesCount,
  activeView,
  onViewChange,
  filters,
  onFilterChange,
}) => {
  const { t } = useTranslation();
  const currentSort = filters?.sort || 'recent';

  const handleSortChange = (newSort: FilterState['sort']) => {
    if (onFilterChange && filters) {
      onFilterChange({ ...filters, sort: newSort });
    }
  };

  return (
    <div className="w-full py-1 flex items-center justify-between gap-3 select-none">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <h2 className="text-[18px] sm:text-[19px] font-bold text-[#0B1A33] tracking-tight tabular-nums whitespace-nowrap">
          {propertiesCount}{' '}
          {propertiesCount > 1
            ? t('immo_properties_available', 'biens disponibles')
            : t('immo_property_available', 'bien disponible')}
          {filters?.wilaya ? ` ${t('immo_in_wilaya', 'à')} ${filters.wilaya}` : ''}
        </h2>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[#DCE5F2] rounded-full"
        />
      </div>

      <div className="hidden sm:flex items-center gap-2.5 shrink-0">
        {onFilterChange && (
          <div className="relative inline-flex items-center">
            <select
              aria-label={t('immo_sort_label', 'Trier les résultats')}
              value={currentSort}
              onChange={(e) => handleSortChange(e.target.value as FilterState['sort'])}
              className="olma-soft-raised appearance-none text-[#0B1A33] text-[12.5px] font-semibold rounded-full ps-3.5 pe-8 h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] cursor-pointer transition-[background-color,box-shadow] duration-150 hover:bg-[#F4F8FE]"
            >
              <option value="recent">{t('immo_sort_recent', 'Plus récents')}</option>
              <option value="price_asc">{t('immo_sort_price_asc', 'Prix croissant')}</option>
              <option value="price_desc">{t('immo_sort_price_desc', 'Prix décroissant')}</option>
              <option value="area_desc">{t('immo_sort_area_desc', 'Surface m²')}</option>
            </select>
            <ArrowUpDown
              className="w-3.5 h-3.5 text-[#1565F6] absolute end-2.5 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        )}

        <div
          role="group"
          aria-label={t('immo_sort_label', "Mode d'affichage des annonces")}
          className="flex items-center p-1 bg-[#EDF2FA] border border-white/90 rounded-full"
        >
          <button
            type="button"
            onClick={() => onViewChange('grid')}
            aria-pressed={activeView === 'grid'}
            className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
              activeView === 'grid'
                ? 'bg-white text-[#0D2B5B] font-semibold shadow-[0_3px_10px_rgba(13,43,91,0.08)]'
                : 'text-[#52637A] hover:text-[#0B1A33]'
            }`}
            title={t('immo_view_grid_title', 'Vue Grille')}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('immo_view_grid', 'Grille')}</span>
          </button>
          <button
            type="button"
            onClick={() => onViewChange('split')}
            aria-pressed={activeView === 'split'}
            className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
              activeView === 'split'
                ? 'bg-white text-[#0D2B5B] font-semibold shadow-[0_3px_10px_rgba(13,43,91,0.08)]'
                : 'text-[#52637A] hover:text-[#0B1A33]'
            }`}
            title={t('immo_view_split', 'Liste + Carte')}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('immo_view_split', 'Liste + Carte')}</span>
          </button>
          <button
            type="button"
            onClick={() => onViewChange('map')}
            aria-pressed={activeView === 'map'}
            className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
              activeView === 'map'
                ? 'bg-white text-[#0D2B5B] font-semibold shadow-[0_3px_10px_rgba(13,43,91,0.08)]'
                : 'text-[#52637A] hover:text-[#0B1A33]'
            }`}
            title={t('immo_view_map', 'Carte')}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('immo_view_map', 'Carte')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
