import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PublicPropertyDTO, PropertyMapResult } from '../../types/realEstate';
import { FilterState } from './SearchFilters';
import { PropertyCard, PropertyCardSkeleton } from './PropertyCard';
import { PropertyMapDeck } from './PropertyMapDeck';
import { OlmaImmoEmptyState } from './OlmaImmoEmptyState';
import { OlmaDesktopToolbar, DesktopSplitRatio } from './OlmaDesktopToolbar';
import { RefreshCw, Eye, EyeOff } from 'lucide-react';

const InteractiveMap = React.lazy(() =>
  import('./InteractiveMap').then((m) => ({ default: m.InteractiveMap }))
);

interface OlmaImmoPropertiesSectionProps {
  properties: PublicPropertyDTO[];
  mapResults: PropertyMapResult[];
  selectedPropertyId?: string;
  onSelectProperty: (id: string) => void;
  viewMode: 'split' | 'grid' | 'list' | 'map';
  onViewModeChange?: (mode: 'split' | 'grid' | 'list' | 'map') => void;
  isLoading: boolean;
  isSearchingMap?: boolean;
  cardRefs: React.MutableRefObject<{ [key: string]: HTMLDivElement | null }>;
  onBoundsChange: (bbox: string | null) => void;
  onResetFilters: () => void;
  filters?: FilterState;
  onFilterChange?: (newFilters: FilterState) => void;
}

function getIsDesktopViewport(): boolean {
  if (typeof window === 'undefined' || !window.innerWidth) return true;
  return window.innerWidth >= 1024;
}

export const OlmaImmoPropertiesSection: React.FC<OlmaImmoPropertiesSectionProps> = ({
  properties, mapResults, selectedPropertyId, onSelectProperty,
  viewMode = 'split', onViewModeChange, isLoading, isSearchingMap = false,
  cardRefs, onBoundsChange, onResetFilters, filters, onFilterChange,
}) => {
  const { t } = useTranslation();
  const [internalMode, setInternalMode] = useState<'split' | 'grid' | 'map'>('split');
  const activeView = (onViewModeChange ? (viewMode === 'list' ? 'grid' : viewMode) : internalMode) as 'split' | 'grid' | 'map';
  const [splitRatio, setSplitRatio] = useState<DesktopSplitRatio>('balanced');
  const [showBottomDeck, setShowBottomDeck] = useState(true);
  const [hoveredPropertyId, setHoveredPropertyId] = useState<string | undefined>(undefined);
  const [isDesktop, setIsDesktop] = useState<boolean>(getIsDesktopViewport);

  useEffect(() => {
    const onResize = () => setIsDesktop(getIsDesktopViewport());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleModeChange = useCallback(
    (mode: 'split' | 'grid' | 'map') => {
      setInternalMode(mode);
      if (onViewModeChange) onViewModeChange(mode);
    },
    [onViewModeChange]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 's' || e.key === 'S') handleModeChange('split');
      if (e.key === 'g' || e.key === 'G') handleModeChange('grid');
      if (e.key === 'm' || e.key === 'M') handleModeChange('map');
      if (e.key === 'Escape') onSelectProperty('');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleModeChange, onSelectProperty]);

  if (isLoading && (activeView === 'grid' || activeView === 'split')) {
    return (
      <div className="space-y-6 my-4" aria-busy="true" aria-label={t('immo_filter_loading', 'Chargement...')}>
        <div className="h-12 bg-white border border-[#DCE5F2] rounded-2xl px-4 flex items-center justify-between animate-pulse">
          <div className="h-4 bg-[#E8EFF8] rounded-md w-44" />
          <div className="h-7 bg-[#E8EFF8] rounded-full w-32" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <PropertyCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (properties.length === 0 && !isLoading && !isSearchingMap && (activeView === 'grid' || activeView === 'split')) {
    return <OlmaImmoEmptyState filters={filters} onResetFilters={onResetFilters} />;
  }

  const getSplitFeedColClass = () => {
    if (splitRatio === 'focus-list') return 'lg:col-span-7 xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4';
    if (splitRatio === 'focus-map') return 'lg:col-span-5 xl:col-span-4 grid grid-cols-1 gap-4';
    return 'lg:col-span-7 xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4';
  };

  const getSplitMapColClass = () => {
    if (splitRatio === 'focus-list') return 'lg:col-span-5 xl:col-span-4 hidden lg:block sticky top-24 h-[calc(100vh-120px)] min-h-[540px]';
    if (splitRatio === 'focus-map') return 'lg:col-span-7 xl:col-span-8 hidden lg:block sticky top-24 h-[calc(100vh-120px)] min-h-[540px]';
    return 'lg:col-span-5 xl:col-span-5 hidden lg:block sticky top-24 h-[calc(100vh-120px)] min-h-[540px]';
  };

  const mapFallback = <div className="w-full h-full bg-[#EDF2FA] animate-pulse rounded-[26px]" />;

  return (
    <div className="space-y-4 relative w-full">
      <OlmaDesktopToolbar
        propertiesCount={properties.length}
        activeView={activeView}
        onViewChange={handleModeChange}
        splitRatio={splitRatio}
        onSplitRatioChange={setSplitRatio}
        filters={filters}
        onFilterChange={onFilterChange}
      />

      {activeView === 'map' && (
        <div className="w-full h-[calc(100vh-190px)] min-h-[540px] rounded-[26px] overflow-hidden border border-[#DCE5F2] shadow-[0_14px_34px_-10px_rgba(13,43,91,0.12)] relative bg-[#EDF2FA] flex flex-col">
          <div className="absolute top-4 start-4 z-30 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setShowBottomDeck(!showBottomDeck)}
              className="px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-sm text-[#0D2B5B] text-[13px] font-semibold shadow-sm border border-white hover:bg-[#F4F8FE] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              {showBottomDeck ? (
                <>
                  <EyeOff className="w-4 h-4 text-[#52637A]" />
                  <span>{t('immo_map_free', 'Carte libre')}</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 text-[#1565F6]" />
                  <span>{t('immo_map_show_previews', 'Afficher aperçus')} ({properties.length})</span>
                </>
              )}
            </button>
          </div>

          {isSearchingMap && (
            <div className="absolute top-4 end-16 z-30 bg-[#0D2B5B] text-white text-[13px] font-medium px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-2 pointer-events-none">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#60A5FA]" />
              <span>{t('immo_map_searching_area', 'Recherche dans cette zone...')}</span>
            </div>
          )}

          {properties.length === 0 && !isLoading && !isSearchingMap && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-[#0D2B5B] text-white px-4 py-2 rounded-full text-[13px] font-medium shadow-lg flex items-center gap-2.5 pointer-events-auto">
              <span>{t('immo_map_empty_area', 'Aucun bien dans cette zone')}</span>
              <button
                type="button"
                onClick={onResetFilters}
                className="font-semibold underline text-[#DBEAFE] hover:text-white transition-colors duration-150 cursor-pointer"
              >
                {t('immo_map_reset', 'Réinitialiser')}
              </button>
            </div>
          )}

          <div className="w-full h-full relative">
            <Suspense fallback={mapFallback}>
              <InteractiveMap
                properties={mapResults.length > 0 ? mapResults : properties}
                selectedPropertyId={selectedPropertyId}
                highlightPropertyId={hoveredPropertyId}
                onSelectProperty={onSelectProperty}
                onBoundsChange={onBoundsChange}
                showFilters={true}
                showPreviewCard={!showBottomDeck}
                className="w-full h-full"
              />
            </Suspense>
          </div>

          <PropertyMapDeck
            properties={properties}
            selectedPropertyId={selectedPropertyId}
            onSelectProperty={onSelectProperty}
            show={showBottomDeck}
          />
        </div>
      )}

      {activeView === 'split' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
          <div className={getSplitFeedColClass()}>
            {properties.map((p) => {
              const isSelected = selectedPropertyId === p.id;
              return (
                <div
                  key={p.id}
                  ref={(el) => { cardRefs.current[p.id] = el; }}
                  onMouseEnter={() => setHoveredPropertyId(p.id)}
                  onMouseLeave={() => setHoveredPropertyId((c) => (c === p.id ? undefined : c))}
                  onClick={() => onSelectProperty(p.id)}
                  className={`rounded-[20px] transition-shadow duration-150 cursor-pointer ${
                    isSelected ? 'ring-2 ring-[#1565F6] ring-offset-2 ring-offset-[#F7F9FC]' : ''
                  }`}
                >
                  <PropertyCard property={p} />
                </div>
              );
            })}
          </div>

          {isDesktop && (
            <div className={getSplitMapColClass()}>
              <Suspense fallback={mapFallback}>
                <InteractiveMap
                  properties={mapResults.length > 0 ? mapResults : properties}
                  selectedPropertyId={selectedPropertyId}
                  highlightPropertyId={hoveredPropertyId}
                  onSelectProperty={onSelectProperty}
                  onBoundsChange={onBoundsChange}
                  className="w-full h-full rounded-[22px] overflow-hidden border border-[#DCE5F2] shadow-[0_14px_34px_-10px_rgba(13,43,91,0.10)]"
                />
              </Suspense>
            </div>
          )}
        </div>
      )}

      {activeView === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 w-full">
          {properties.map((p) => {
            const isSelected = selectedPropertyId === p.id;
            return (
              <div
                key={p.id}
                ref={(el) => { cardRefs.current[p.id] = el; }}
                onMouseEnter={() => setHoveredPropertyId(p.id)}
                onMouseLeave={() => setHoveredPropertyId((c) => (c === p.id ? undefined : c))}
                onClick={() => onSelectProperty(p.id)}
                className={`rounded-[20px] transition-shadow duration-150 cursor-pointer ${
                  isSelected ? 'ring-2 ring-[#1565F6] ring-offset-2 ring-offset-[#F7F9FC]' : ''
                }`}
              >
                <PropertyCard property={p} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
