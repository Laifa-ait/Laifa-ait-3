import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Heart, Calendar, Building2, PlusCircle, Compass, Clock,
  ArrowRight, CheckCircle2, UserCheck, Bell, Map,
} from 'lucide-react';
import { UnifiedStayItem } from './ProfileStayCard';
import { ProfileTab } from './ProfileNavTabs';

export interface ProfileDashboardMetrics {
  favoritesCount: number;
  staysAndVisitsCount: number;
  upcomingStaysCount: number;
  ownerPropertiesCount: number;
  ownerPendingRequestsCount: number;
  recentActivity: UnifiedStayItem[];
}

interface ProfileOverviewSectionProps {
  metrics: ProfileDashboardMetrics;
  isLoading: boolean;
  profileCompleteness: number;
  missingProfileFields: string[];
  onNavigateTab: (tab: ProfileTab) => void;
}

export const ProfileOverviewSection: React.FC<ProfileOverviewSectionProps> = ({
  metrics,
  isLoading,
  profileCompleteness,
  missingProfileFields,
  onNavigateTab,
}) => {
  const { t } = useTranslation();

  const statusLabel = (status: string): string => {
    const map: Record<string, string> = {
      pending: t('immo_status_pending', 'En attente'),
      confirmed: t('immo_status_confirmed', 'Confirmé'),
      accepted: t('immo_status_accepted', 'Acceptée'),
      completed: t('immo_status_completed', 'Terminé'),
      cancelled: t('immo_status_cancelled', 'Annulé'),
      rejected: t('immo_status_rejected', 'Refusé'),
      declined: t('immo_status_declined', 'Refusée'),
    };
    return map[status] || status;
  };

  const kpiCards = [
    {
      label: t('immo_kpi_favorites', 'Biens favoris'),
      value: metrics.favoritesCount,
      hint: t('immo_kpi_saved', 'Sauvegardés'),
      icon: Heart,
      iconBg: 'bg-rose-50 text-rose-600',
      onClick: () => onNavigateTab('favorites'),
    },
    {
      label: t('immo_tab_stays', 'Séjours & Visites'),
      value: metrics.staysAndVisitsCount,
      hint: `${metrics.upcomingStaysCount} ${t('immo_kpi_ongoing', 'en cours')}`,
      icon: Calendar,
      iconBg: 'bg-[#E7F0FD] text-[#1565F6]',
      onClick: () => onNavigateTab('stays'),
    },
    {
      label: t('immo_kpi_my_listings', 'Mes annonces'),
      value: metrics.ownerPropertiesCount,
      hint: t('immo_kpi_owner_hint', 'Espace annonceur'),
      icon: Building2,
      iconBg: 'bg-[#EDF2FA] text-[#0D2B5B]',
      to: '/immo/owner',
    },
    {
      label: t('immo_kpi_to_handle', 'À traiter'),
      value: metrics.ownerPendingRequestsCount,
      hint:
        metrics.ownerPendingRequestsCount > 0
          ? t('immo_kpi_action_required', 'Action requise')
          : t('immo_kpi_all_clear', 'Tout est à jour'),
      icon: Bell,
      iconBg: metrics.ownerPendingRequestsCount > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700',
      to: '/immo/owner',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const body = (
            <div className="olma-soft-card rounded-[20px] p-4 space-y-2.5 h-full transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 text-start">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#52637A] truncate">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              {isLoading ? (
                <div className="h-7 w-12 rounded-lg bg-[#E8EFF8] animate-pulse" />
              ) : (
                <div className="text-2xl font-extrabold text-[#0B1A33] tabular-nums leading-none">{card.value}</div>
              )}
              <p className="text-[11px] font-medium text-[#52637A]">{card.hint}</p>
            </div>
          );

          return card.to ? (
            <Link key={card.label} to={card.to} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] rounded-[20px]">
              {body}
            </Link>
          ) : (
            <button key={card.label} type="button" onClick={card.onClick} className="block w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] rounded-[20px]">
              {body}
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="olma-soft-card rounded-[24px] p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_quick_actions', 'Actions rapides')}
          </h2>
          <span className="text-xs text-[#52637A]">{t('immo_direct_access', 'Accès direct')}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <Link to="/immo/publish" className="olma-soft-navy-cta rounded-[18px] p-3.5 text-white flex flex-col justify-between gap-3 transition-transform active:scale-[0.98]">
            <PlusCircle className="w-5 h-5 text-[#93C5FD]" />
            <div>
              <p className="text-xs font-bold leading-tight">{t('immo_publish_property', 'Publier un bien')}</p>
              <p className="text-[11px] text-blue-200 mt-0.5">{t('immo_quick_publish_sub', 'Vente ou location')}</p>
            </div>
          </Link>
          <Link to="/immo/owner" className="olma-soft-raised rounded-[18px] p-3.5 text-[#0B1A33] hover:bg-[#F4F8FE] flex flex-col justify-between gap-3 transition-[background-color,transform] active:scale-[0.98]">
            <Building2 className="w-5 h-5 text-[#1565F6]" />
            <div>
              <p className="text-xs font-bold leading-tight">{t('immo_kpi_my_listings', 'Mes annonces')}</p>
              <p className="text-[11px] text-[#52637A] mt-0.5">{t('immo_quick_manage_sub', 'Gérer mon parc')}</p>
            </div>
          </Link>
          <Link to="/immo/map" className="olma-soft-raised rounded-[18px] p-3.5 text-[#0B1A33] hover:bg-[#F4F8FE] flex flex-col justify-between gap-3 transition-[background-color,transform] active:scale-[0.98]">
            <Map className="w-5 h-5 text-[#1565F6]" />
            <div>
              <p className="text-xs font-bold leading-tight">{t('immo_view_map', 'Carte')}</p>
              <p className="text-[11px] text-[#52637A] mt-0.5">{t('immo_quick_map_sub', 'Explorer sur la carte')}</p>
            </div>
          </Link>
          <Link to="/immo" className="olma-soft-raised rounded-[18px] p-3.5 text-[#0B1A33] hover:bg-[#F4F8FE] flex flex-col justify-between gap-3 transition-[background-color,transform] active:scale-[0.98]">
            <Compass className="w-5 h-5 text-[#0F7A4D]" />
            <div>
              <p className="text-xs font-bold leading-tight">{t('immo_nav_explore', 'Explorer')}</p>
              <p className="text-[11px] text-[#52637A] mt-0.5">{t('immo_quick_explore_sub', 'Carte & annonces')}</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Profile Completeness */}
      {profileCompleteness < 100 && (
        <div className="olma-soft-card rounded-[24px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#DCE5F2]">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1565F6]" />
              <h3 className="text-sm font-bold text-[#0B1A33] tabular-nums">
                {t('immo_complete_profile', 'Complétez votre profil')} ({profileCompleteness}%)
              </h3>
            </div>
            <div className="w-full h-2 bg-[#EDF2FA] rounded-full overflow-hidden">
              <div className="h-full bg-[#1565F6] rounded-full transition-[width] duration-300" style={{ width: `${profileCompleteness}%` }} />
            </div>
            <p className="text-xs text-[#52637A]">
              {t('immo_complete_profile_hint', {
                fields: missingProfileFields.join(', '),
                defaultValue: `Ajoutez ${missingProfileFields.join(', ')} pour accélérer vos demandes de visite et réservations.`,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            className="px-4 py-2.5 rounded-full bg-[#E7F0FD] hover:bg-[#D6E6FC] text-[#1565F6] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {t('immo_complete_btn', 'Compléter')}
          </button>
        </div>
      )}

      {/* Recent Activity */}
      <div className="olma-soft-card rounded-[24px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_recent_activity', 'Activité récente')}
          </h2>
          <button type="button" onClick={() => onNavigateTab('stays')} className="text-xs font-bold text-[#1565F6] hover:text-[#104FC4] inline-flex items-center gap-1 cursor-pointer">
            <span>{t('immo_see_all', 'Tout voir')}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-16 rounded-2xl bg-[#EDF2FA]" />
            <div className="h-16 rounded-2xl bg-[#EDF2FA]" />
          </div>
        ) : metrics.recentActivity.length === 0 ? (
          <div className="rounded-2xl bg-[#F7F9FC] border border-[#E3EAF5] p-6 text-center space-y-2">
            <Clock className="w-6 h-6 text-[#52637A] mx-auto" />
            <p className="text-xs font-bold text-[#0B1A33]">{t('immo_no_recent_activity', 'Aucune activité récente')}</p>
            <p className="text-xs text-[#52637A]">
              {t('immo_no_recent_activity_desc', "Vos prochaines réservations de séjours et visites planifiées s'afficheront ici.")}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8EFF8]">
            {metrics.recentActivity.slice(0, 4).map((item) => (
              <Link key={item.id} to={`/immo/property/${item.propertyId}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-[#F7F9FC] -mx-2 px-2 rounded-xl transition-colors">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0B1A33] truncate">{item.propertyTitle}</p>
                  <p className="text-[11px] text-[#52637A] mt-0.5 tabular-nums">
                    {item.type === 'stay' ? t('immo_listing_stay', 'Séjour') : t('immo_type_visit', 'Visite')} · {item.date}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1565F6] shrink-0">
                  {item.status === 'confirmed' || item.status === 'accepted' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F7A4D]" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span>{statusLabel(item.status)}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
