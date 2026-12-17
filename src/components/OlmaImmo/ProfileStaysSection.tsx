import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Calendar, ArrowRight, Search, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiGet } from '../../lib/api';
import { Booking, PropertyVisit } from '../../types/realEstate';
import { ProfileStayCard, UnifiedStayItem } from './ProfileStayCard';

type StatusFilter = 'all' | 'active' | 'past';

export const ProfileStaysSection: React.FC = () => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'stay' | 'visit'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<UnifiedStayItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStaysAndVisits = useCallback(async () => {
    setIsLoading(true);
    try {
      const [bookingsRes, visitsRes] = await Promise.allSettled([
        apiGet<{ success: boolean; data?: Booking[] }>('/api/v1/real-estate/my-bookings'),
        apiGet<{ success: boolean; data?: PropertyVisit[] }>('/api/v1/real-estate/my-visits'),
      ]);

      const unified: UnifiedStayItem[] = [];

      if (bookingsRes.status === 'fulfilled' && bookingsRes.value?.success && Array.isArray(bookingsRes.value.data)) {
        bookingsRes.value.data.forEach((b) => {
          unified.push({
            id: b.id,
            propertyId: b.propertyId,
            propertyTitle: b.propertyTitle || t('immo_stay_badge', 'Séjour Vacances'),
            wilaya: b.propertyWilaya || 'Algérie',
            commune: b.propertyCommune || '',
            type: 'stay',
            date: `${b.startDate} → ${b.endDate}`,
            status: b.status,
            price: b.totalPriceDZD,
            imageUrl: b.propertyImage,
          });
        });
      }

      if (visitsRes.status === 'fulfilled' && visitsRes.value?.success && Array.isArray(visitsRes.value.data)) {
        visitsRes.value.data.forEach((v) => {
          const visitWithMeta = v as PropertyVisit & { propertyTitle?: string; wilaya?: string; commune?: string };
          unified.push({
            id: v.id,
            propertyId: v.propertyId,
            propertyTitle: visitWithMeta.propertyTitle || t('immo_visit_badge', 'Rendez-vous Visite'),
            wilaya: visitWithMeta.wilaya || 'Algérie',
            commune: visitWithMeta.commune || '',
            type: 'visit',
            date: `${v.preferredDate}${v.timeSlot ? ` (${v.timeSlot})` : ''}`,
            status: v.status,
            price: undefined,
          });
        });
      }

      setItems(unified);
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchStaysAndVisits();
  }, [fetchStaysAndVisits]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (statusFilter === 'active' && !['pending', 'confirmed', 'accepted'].includes(item.status)) {
        return false;
      }
      if (statusFilter === 'past' && !['completed', 'cancelled', 'rejected', 'declined'].includes(item.status)) {
        return false;
      }
      if (!q) return true;
      return (
        item.propertyTitle.toLowerCase().includes(q) ||
        item.wilaya.toLowerCase().includes(q) ||
        item.commune.toLowerCase().includes(q)
      );
    });
  }, [items, filter, statusFilter, searchQuery]);

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E3EAF5]">
        <div>
          <h2 className="text-lg font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_stays_title', 'Mes Séjours & Visites')}
          </h2>
          <p className="text-xs text-[#52637A] mt-0.5">
            {t('immo_stays_subtitle', 'Suivez en direct vos réservations de séjours et vos rendez-vous de visite')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchStaysAndVisits}
            aria-label={t('immo_refresh', 'Actualiser')}
            className="w-9 h-9 rounded-full olma-soft-raised text-[#52637A] hover:text-[#1565F6] flex items-center justify-center transition-colors cursor-pointer"
            title={t('immo_refresh', 'Actualiser')}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52637A] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('immo_stays_search_placeholder', 'Filtrer par titre ou wilaya...')}
            className="w-full ps-9 pe-3.5 py-2 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs text-[#0B1A33] placeholder:text-[#52637A] focus:outline-none focus:border-[#1565F6]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[#EDF2FA] rounded-full">
            {[
              { id: 'all' as const, label: `${t('immo_stays_tab_all', 'Tous')} (${items.length})` },
              { id: 'stay' as const, label: t('immo_stays_tab_stays', 'Séjours') },
              { id: 'visit' as const, label: t('immo_stays_tab_visits', 'Visites') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                  filter === tab.id ? 'bg-white text-[#1565F6] shadow-2xs' : 'text-[#475870] hover:text-[#0B1A33]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label={t('immo_stays_status_all', 'Tous statuts')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-3 py-2 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-semibold text-[#0B1A33] focus:outline-none focus:border-[#1565F6] cursor-pointer"
          >
            <option value="all">{t('immo_stays_status_all', 'Tous statuts')}</option>
            <option value="active">{t('immo_stays_status_active', 'En cours / Confirmés')}</option>
            <option value="past">{t('immo_stays_status_past', 'Terminés / Annulés')}</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-24 rounded-2xl bg-[#EDF2FA]" />
          <div className="h-24 rounded-2xl bg-[#EDF2FA]" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mx-auto border border-[#CFE0FB]">
            <Calendar className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-extrabold text-[#0B1A33]">
            {items.length === 0
              ? t('immo_stays_empty_title', 'Aucune réservation pour le moment')
              : t('immo_stays_empty_filter_title', 'Aucun résultat pour ce filtre')}
          </h3>
          <p className="text-xs text-[#52637A] max-w-sm mx-auto">
            {items.length === 0
              ? t('immo_stays_empty_desc', 'Découvrez nos villas, appartements et résidences disponibles partout en Algérie.')
              : t('immo_stays_empty_filter_desc', 'Essayez de modifier votre recherche ou de réinitialiser le statut sélectionné.')}
          </p>
          {items.length === 0 ? (
            <Link
              to="/immo"
              className="olma-soft-navy-cta inline-flex items-center gap-1.5 px-5 py-2.5 text-white rounded-full text-xs font-bold transition-transform active:scale-[0.97] mt-1"
            >
              <span>{t('immo_stays_explore_cta', 'Explorer les biens')}</span>
              <ArrowRight className="w-4 h-4 text-[#93C5FD] rtl:rotate-180" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-bold text-[#1565F6] hover:underline cursor-pointer"
            >
              {t('immo_reset_filters', 'Réinitialiser les filtres')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <ProfileStayCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
};
