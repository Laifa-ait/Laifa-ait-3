import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { StoredProperty, PropertyStatus } from '../../../types/realEstate';
import { Building2, PlusCircle, Search, SlidersHorizontal, X } from 'lucide-react';
import { OwnerPropertyCard } from '../OwnerPropertyCard';
import { OlmaButton, OlmaSurface } from '../primitives';

interface OwnerPropertiesListProps {
  properties: StoredProperty[];
  isLoading: boolean;
  onUpdateStatus: (propertyId: string, status: PropertyStatus) => void;
  onDeleteProperty?: (propertyId: string, title: string) => void;
}

type ListingFilter = 'all' | 'sale' | 'rent_long' | 'rent_short';
type SortOption = 'recent' | 'views' | 'price_asc' | 'price_desc';

export const OwnerPropertiesList: React.FC<OwnerPropertiesListProps> = ({
  properties,
  isLoading,
  onUpdateStatus,
  onDeleteProperty,
}) => {
  const { t } = useTranslation();
  const [selectedStatusTab, setSelectedStatusTab] = useState<string>('all');
  const [listingFilter, setListingFilter] = useState<ListingFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = properties.filter((p) => {
      if (selectedStatusTab !== 'all' && p.status !== selectedStatusTab) return false;
      if (listingFilter !== 'all' && p.listingType !== listingFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.location?.commune || ''} ${p.location?.wilaya || ''} ${p.propertyType || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'views') return (b.viewsCount || 0) - (a.viewsCount || 0);
      if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [properties, selectedStatusTab, listingFilter, searchQuery, sortBy]);

  const hasActiveFilters = listingFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <OlmaSurface
      variant="default"
      elevation="card"
      padding="lg"
      className="olma-soft-card rounded-[24px] space-y-5"
    >
      {/* Status Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-[#E3EAF5]">
        {[
          { id: 'all', label: t('immo_owner_all_listings', 'Toutes les annonces'), count: properties.length },
          { id: 'active', label: t('immo_status_active', 'En ligne'), count: properties.filter((p) => p.status === 'active').length },
          { id: 'pending', label: t('immo_status_pending', 'En vérification'), count: properties.filter((p) => p.status === 'pending').length },
          { id: 'paused', label: t('immo_status_paused', 'En pause'), count: properties.filter((p) => p.status === 'paused').length },
        ].map((tab) => {
          const isActive = selectedStatusTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStatusTab(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 ${
                isActive
                  ? 'olma-soft-active-pill text-[#1565F6]'
                  : 'olma-soft-raised text-[#475870] hover:text-[#0B1A33]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                  isActive ? 'bg-[#1565F6] text-white' : 'bg-[#EDF2FA] text-[#52637A]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search, Listing Type & Sort Toolbar */}
      {properties.length > 0 && (
        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7D94] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('immo_owner_search_listings', 'Rechercher par titre, commune ou wilaya...')}
              aria-label={t('immo_owner_search_listings', 'Rechercher par titre, commune ou wilaya...')}
              className="w-full ps-9 pe-8 py-2.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-medium text-[#0B1A33] placeholder:text-[#7A8BA3] focus:outline-none focus:border-[#1565F6] focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('superapp.close', 'Fermer')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[#6B7D94] hover:text-[#0B1A33] p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={listingFilter}
              onChange={(e) => setListingFilter(e.target.value as ListingFilter)}
              aria-label={t('immo_owner_all_offer_types', "Tous types d'offres")}
              className="px-3.5 py-2.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-semibold text-[#0B1A33] focus:outline-none focus:border-[#1565F6] cursor-pointer"
            >
              <option value="all">{t('immo_owner_all_offer_types', "Tous types d'offres")}</option>
              <option value="sale">{t('immo_listing_sale', 'Vente')}</option>
              <option value="rent_long">{t('immo_owner_rent_long', 'Location longue durée')}</option>
              <option value="rent_short">{t('immo_owner_rent_short', 'Séjour / Vacances')}</option>
            </select>

            <div className="relative flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#52637A] absolute start-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label={t('immo_sort_aria', 'Trier les résultats')}
                className="ps-8 pe-3.5 py-2.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-semibold text-[#0B1A33] focus:outline-none focus:border-[#1565F6] cursor-pointer"
              >
                <option value="recent">{t('immo_sort_recent', 'Plus récentes')}</option>
                <option value="views">{t('immo_owner_sort_views', 'Plus consultées')}</option>
                <option value="price_desc">{t('immo_sort_price_desc', 'Prix décroissant')}</option>
                <option value="price_asc">{t('immo_sort_price_asc', 'Prix croissant')}</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3.5 animate-pulse py-2" aria-label={t('immo_processing', 'Traitement...')}>
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-32 rounded-[20px] bg-[#EEF3FA]" />
          ))}
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mx-auto">
            <Building2 className="w-7 h-7 text-[#1565F6]" />
          </div>
          <h3 className="text-base font-extrabold text-[#0B1A33] tracking-tight">
            {hasActiveFilters
              ? t('immo_owner_empty_filter', 'Aucune annonce ne correspond à vos filtres')
              : t('immo_owner_empty_state', 'Aucune annonce dans cet état')}
          </h3>
          <p className="text-xs text-[#52637A] max-w-sm mx-auto">
            {hasActiveFilters
              ? t('immo_owner_empty_filter_desc', 'Essayez un autre mot-clé ou réinitialisez vos filtres.')
              : t('immo_owner_empty_desc', "Publiez dès aujourd'hui votre premier bien immobilier pour toucher des milliers d'acquéreurs.")}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setListingFilter('all');
                setSelectedStatusTab('all');
              }}
              className="px-4 py-2 rounded-full bg-[#EDF2FA] hover:bg-[#DDE6F4] text-[#0D2B5B] text-xs font-bold transition-colors cursor-pointer"
            >
              {t('immo_reset_filters', 'Réinitialiser les filtres')}
            </button>
          ) : (
            <OlmaButton
              as={Link}
              to="/immo/publish"
              variant="primary"
              size="md"
              radius="full"
              className="olma-soft-navy-cta mt-2"
            >
              <PlusCircle className="w-4 h-4 me-1.5" />
              <span>{t('immo_owner_publish_cta', 'Déposer une annonce')}</span>
            </OlmaButton>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredProperties.map((property) => (
            <OwnerPropertyCard
              key={property.id}
              property={property}
              onUpdateStatus={onUpdateStatus}
              onDelete={onDeleteProperty}
            />
          ))}
        </div>
      )}
    </OlmaSurface>
  );
};
