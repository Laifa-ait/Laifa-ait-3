import React from 'react';
import { Building2, Calendar, CalendarCheck, Banknote, PlusCircle, RefreshCw, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { OlmaButton, OlmaSurface } from '../primitives';

interface OwnerHeaderStatsProps {
  propertiesCount: number;
  totalViews?: number;
  visitsCount: number;
  bookingsCount: number;
  totalRevenueDZD: number;
  pendingVisitsCount?: number;
  pendingBookingsCount?: number;
  isLoading?: boolean;
  onRefresh?: () => void;
}

export const OwnerHeaderStats: React.FC<OwnerHeaderStatsProps> = ({
  propertiesCount,
  totalViews = 0,
  visitsCount,
  bookingsCount,
  totalRevenueDZD,
  pendingVisitsCount = 0,
  pendingBookingsCount = 0,
  isLoading = false,
  onRefresh,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      {/* Top title and publish button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_owner_title', 'Tableau de bord Annonceur & Propriétaire')}
          </h1>
          <p className="text-xs sm:text-sm text-[#52637A] mt-1">
            {t('immo_owner_subtitle', 'Gérez votre parc immobilier, vos demandes de visite et vos réservations de séjours.')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label={t('immo_refresh', 'Actualiser')}
              title={t('immo_refresh', 'Actualiser')}
              className="w-10 h-10 rounded-full olma-soft-raised text-[#475870] hover:text-[#1565F6] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
          <OlmaButton
            as={Link}
            to="/immo/publish"
            variant="primary"
            size="md"
            radius="full"
            className="olma-soft-navy-cta shrink-0"
          >
            <PlusCircle className="w-4 h-4 me-1.5" />
            <span>{t('immo_owner_publish_cta', 'Déposer une annonce')}</span>
          </OlmaButton>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <OlmaSurface
          variant="default"
          elevation="card"
          padding="md"
          className="olma-soft-card rounded-[20px] space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#52637A]">
              {t('immo_owner_kpi_online', 'Biens en ligne')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#0B1A33] tabular-nums">
            {propertiesCount}
          </div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-[#52637A] tabular-nums">
            <Eye className="w-3 h-3 text-[#1565F6]" />
            <span>
              {new Intl.NumberFormat('fr-DZ').format(totalViews)}{' '}
              {t('immo_owner_kpi_views', 'vues cumulées')}
            </span>
          </div>
        </OlmaSurface>

        <OlmaSurface
          variant="default"
          elevation="card"
          padding="md"
          className="olma-soft-card rounded-[20px] space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#52637A]">
              {t('immo_owner_kpi_visits', 'Visites demandées')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#0B1A33] tabular-nums">
              {visitsCount}
            </span>
            {pendingVisitsCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
                {pendingVisitsCount} {t('immo_owner_kpi_pending_badge', 'en attente')}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#52637A]">
            {t('immo_owner_kpi_visits_hint', 'Rendez-vous sur site')}
          </p>
        </OlmaSurface>

        <OlmaSurface
          variant="default"
          elevation="card"
          padding="md"
          className="olma-soft-card rounded-[20px] space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#52637A]">
              {t('immo_owner_kpi_bookings', 'Réservations séjours')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#0B1A33] tabular-nums">
              {bookingsCount}
            </span>
            {pendingBookingsCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
                {pendingBookingsCount} {t('immo_owner_kpi_to_validate', 'à valider')}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#52637A]">
            {t('immo_owner_kpi_bookings_hint', 'Locations courte durée')}
          </p>
        </OlmaSurface>

        <OlmaSurface
          variant="default"
          elevation="card"
          padding="md"
          className="olma-soft-card rounded-[20px] space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#52637A]">
              {t('immo_owner_kpi_revenue', 'Volume généré')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#1565F6] tabular-nums">
            {new Intl.NumberFormat('fr-DZ').format(totalRevenueDZD)}{' '}
            <span className="text-xs font-bold">{t('immo_currency', 'DA')}</span>
          </div>
          <p className="text-[11px] text-[#52637A]">
            {t('immo_owner_kpi_revenue_hint', 'Séjours confirmés & terminés')}
          </p>
        </OlmaSurface>
      </div>
    </div>
  );
};
