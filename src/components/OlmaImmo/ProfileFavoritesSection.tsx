import React, { useState, useEffect, useMemo } from 'react';
import { Heart, ArrowRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PublicPropertyDTO, PropertyListResponse } from '../../types/realEstate';
import { PropertyCard, PropertyCardSkeleton } from './PropertyCard';
import { getFavoritePropertyIds } from '../../utils/realEstateFavorites';
import { apiGet } from '../../lib/api';
import { safeLogger } from "../../utils/logger";

type FavTypeFilter = 'all' | 'sale' | 'rent_long' | 'rent_short';
type FavSort = 'recent' | 'price_asc' | 'price_desc';

export const ProfileFavoritesSection: React.FC = () => {
  const { t } = useTranslation();
  const [properties, setProperties] = useState<PublicPropertyDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<FavTypeFilter>('all');
  const [sortBy, setSortBy] = useState<FavSort>('recent');

  const loadFavorites = async () => {
    const ids = getFavoritePropertyIds();
    if (ids.length === 0) {
      setProperties([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiGet<PropertyListResponse>('/api/v1/real-estate/properties?limit=50');
      if (res.success && res.data) {
        setProperties(res.data.filter((p) => ids.includes(p.id)));
      }
    } catch (err) {
      safeLogger.error('Failed to load favorite properties:', { err: err });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFavorites();
    const handleUpdate = () => loadFavorites();
    window.addEventListener('olma_immo:favorites_updated', handleUpdate);
    return () => window.removeEventListener('olma_immo:favorites_updated', handleUpdate);
  }, []);

  const handleFavoriteToggle = (id: string, isFav: boolean) => {
    if (!isFav) {
      setProperties((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = properties.filter((p) => {
      if (typeFilter !== 'all' && p.listingType !== typeFilter) return false;
      if (!q) return true;
      const loc = `${p.location?.commune || ''} ${p.location?.wilaya || ''}`.toLowerCase();
      return p.title.toLowerCase().includes(q) || loc.includes(q);
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [properties, searchQuery, typeFilter, sortBy]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <PropertyCardSkeleton />
        <PropertyCardSkeleton />
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="olma-soft-card rounded-[24px] p-8 md:p-10 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mx-auto border border-[#CFE0FB]">
          <Heart className="w-8 h-8 text-[#1565F6]" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_fav_empty_title', 'Vos biens favoris apparaîtront ici')}
          </h3>
          <p className="text-xs text-[#52637A] max-w-md mx-auto">
            {t('immo_fav_empty_desc', "Sauvegardez vos coups de cœur pour comparer les prix, les surfaces et les quartiers en un coup d'œil.")}
          </p>
        </div>
        <Link
          to="/immo"
          className="olma-soft-navy-cta inline-flex items-center gap-2 py-3 px-6 text-white rounded-full font-bold text-xs transition-transform active:scale-[0.97]"
        >
          <span>{t('immo_fav_explore_cta', "Explorer l'immobilier")}</span>
          <ArrowRight className="w-4 h-4 text-[#93C5FD] rtl:rotate-180" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search, Type Filter & Sort Bar */}
      <div className="olma-soft-card rounded-[22px] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#52637A] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('immo_fav_search_placeholder', 'Rechercher un favori (titre, wilaya, commune)...')}
              className="w-full ps-9 pe-3.5 py-2.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs text-[#0B1A33] placeholder:text-[#52637A] focus:outline-none focus:border-[#1565F6] focus:ring-2 focus:ring-[#1565F6]/15"
            />
          </div>

          <select
            aria-label={t('immo_sort_aria', 'Trier les résultats')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as FavSort)}
            className="px-3.5 py-2.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-semibold text-[#0B1A33] focus:outline-none focus:border-[#1565F6] cursor-pointer"
          >
            <option value="recent">{t('immo_fav_sort_recent', 'Récemment ajoutés')}</option>
            <option value="price_asc">{t('immo_sort_price_asc', 'Prix croissant')}</option>
            <option value="price_desc">{t('immo_sort_price_desc', 'Prix décroissant')}</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all' as const, label: t('immo_all', 'Tout') },
              { id: 'sale' as const, label: t('immo_listing_sale', 'Vente') },
              { id: 'rent_long' as const, label: t('immo_listing_rent', 'Location') },
              { id: 'rent_short' as const, label: t('immo_listing_stay', 'Séjour') },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setTypeFilter(pill.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === pill.id
                    ? 'olma-soft-active-pill text-[#1565F6] font-bold'
                    : 'bg-[#F7F9FC] text-[#52637A] hover:text-[#0B1A33]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-semibold text-[#52637A] tabular-nums">
            {filteredProperties.length} {t('immo_properties_count', { count: filteredProperties.length, defaultValue: filteredProperties.length > 1 ? 'biens' : 'bien' })}
          </span>
        </div>
      </div>

      {filteredProperties.length === 0 ? (
        <div className="olma-soft-card rounded-[22px] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#0B1A33]">
            {t('immo_fav_no_match', 'Aucun favori ne correspond à ce filtre')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setTypeFilter('all');
            }}
            className="text-xs font-bold text-[#1565F6] hover:underline cursor-pointer"
          >
            {t('immo_reset_filters', 'Réinitialiser les filtres')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onFavoriteToggle={handleFavoriteToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
};
