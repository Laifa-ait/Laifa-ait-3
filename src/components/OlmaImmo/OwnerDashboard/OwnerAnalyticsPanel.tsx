import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, TrendingUp, AlertCircle, ArrowUpRight, Calendar, KeyRound } from 'lucide-react';
import { StoredProperty, VisitRequest, Booking } from '../../../types/realEstate';

interface OwnerAnalyticsPanelProps {
  properties: StoredProperty[];
  visits: VisitRequest[];
  bookings: Booking[];
  onJumpToTab: (tab: 'properties' | 'visits' | 'bookings') => void;
}

export const OwnerAnalyticsPanel: React.FC<OwnerAnalyticsPanelProps> = ({
  properties,
  visits,
  bookings,
  onJumpToTab,
}) => {
  const { t } = useTranslation();

  const breakdown = useMemo(() => {
    const active = properties.filter((p) => p.status === 'active').length;
    const pending = properties.filter((p) => p.status === 'pending').length;
    const paused = properties.filter((p) => p.status === 'paused').length;
    const other = Math.max(0, properties.length - active - pending - paused);
    const total = properties.length || 1;
    return {
      active,
      pending,
      paused,
      other,
      activePct: Math.round((active / total) * 100),
      pendingPct: Math.round((pending / total) * 100),
      pausedPct: Math.round((paused / total) * 100),
    };
  }, [properties]);

  const topProperties = useMemo(() => {
    return [...properties]
      .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
      .slice(0, 4);
  }, [properties]);

  const maxViews = Math.max(1, ...topProperties.map((p) => p.viewsCount || 0));
  const pendingVisits = visits.filter((v) => v.status === 'pending').length;
  const pendingBookings = bookings.filter((b) => b.status === 'pending').length;
  const totalPending = pendingVisits + pendingBookings;

  if (properties.length === 0 && visits.length === 0 && bookings.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Portfolio Status & Top Views */}
      <div className="lg:col-span-8 olma-soft-card rounded-[24px] p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1A33]">
                {t('immo_owner_perf_title', 'Performance du parc')}
              </h2>
              <p className="text-[11px] text-[#52637A]">
                {t('immo_owner_perf_subtitle', 'Répartition des statuts et annonces les plus consultées')}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#1565F6] bg-[#E7F0FD] px-2.5 py-1 rounded-full tabular-nums">
            {properties.length} {t('immo_properties_count', { count: properties.length, defaultValue: properties.length > 1 ? 'biens' : 'bien' })}
          </span>
        </div>

        {/* Stacked Portfolio Health Bar */}
        {properties.length > 0 && (
          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full bg-[#EDF2FA] overflow-hidden flex">
              {breakdown.active > 0 && (
                <div
                  className="bg-emerald-500 h-full transition-[width] duration-300"
                  style={{ width: `${breakdown.activePct}%` }}
                  title={`${t('immo_status_active', 'En ligne')} : ${breakdown.active}`}
                />
              )}
              {breakdown.pending > 0 && (
                <div
                  className="bg-amber-400 h-full transition-[width] duration-300"
                  style={{ width: `${breakdown.pendingPct}%` }}
                  title={`${t('immo_status_pending', 'En vérification')} : ${breakdown.pending}`}
                />
              )}
              {breakdown.paused > 0 && (
                <div
                  className="bg-slate-400 h-full transition-[width] duration-300"
                  style={{ width: `${breakdown.pausedPct}%` }}
                  title={`${t('immo_status_paused', 'En pause')} : ${breakdown.paused}`}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-[#52637A] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {t('immo_status_active', 'En ligne')} : <strong className="text-[#0B1A33]">{breakdown.active}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                {t('immo_status_pending', 'En attente')} : <strong className="text-[#0B1A33]">{breakdown.pending}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                {t('immo_status_paused', 'En pause')} : <strong className="text-[#0B1A33]">{breakdown.paused}</strong>
              </span>
            </div>
          </div>
        )}

        {/* Top Viewed Properties */}
        {topProperties.length > 0 && (
          <div className="space-y-2.5 pt-1 border-t border-[#E3EAF5]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#52637A]">
              {t('immo_owner_top_viewed', 'Annonces les plus consultées')}
            </p>
            <div className="space-y-2">
              {topProperties.map((prop) => {
                const views = prop.viewsCount || 0;
                const widthPct = Math.max(6, Math.round((views / maxViews) * 100));
                return (
                  <Link
                    key={prop.id}
                    to={`/immo/property/${prop.id}`}
                    className="group block p-2 rounded-xl hover:bg-[#F7F9FC] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-bold text-[#0B1A33] group-hover:text-[#1565F6] truncate">
                        {prop.title}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#52637A] shrink-0 tabular-nums">
                        <Eye className="w-3 h-3 text-[#1565F6]" />
                        {views}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EDF2FA] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1565F6] transition-[width] duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Pending Actions & Priority Queue */}
      <div className="lg:col-span-4 olma-soft-card rounded-[24px] p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  totalPending > 0
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-extrabold text-[#0B1A33]">
                {t('immo_owner_pending_actions', 'Actions en attente')}
              </h2>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                totalPending > 0
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              {totalPending}
            </span>
          </div>

          {totalPending === 0 ? (
            <p className="text-xs text-[#52637A] leading-relaxed bg-[#F7F9FC] rounded-2xl p-3.5 border border-[#E3EAF5]">
              {t('immo_owner_no_pending', "Tout est à jour. Aucune demande de visite ni réservation de séjour n'attend votre validation.")}
            </p>
          ) : (
            <div className="space-y-2">
              {pendingVisits > 0 && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('visits')}
                  className="w-full p-3 rounded-2xl bg-amber-50/70 hover:bg-amber-50 border border-amber-200 text-start flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Calendar className="w-4 h-4 text-amber-700 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0B1A33] tabular-nums">
                        {pendingVisits} {t('immo_owner_visits_to_confirm', 'visite(s) à confirmer')}
                      </p>
                      <p className="text-[11px] text-[#52637A] truncate">
                        {t('immo_owner_validate_slots', 'Validez les créneaux demandés')}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-amber-700 shrink-0 rtl:-scale-x-100" />
                </button>
              )}

              {pendingBookings > 0 && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('bookings')}
                  className="w-full p-3 rounded-2xl bg-[#E7F0FD]/75 hover:bg-[#E7F0FD] border border-[#CFE0FB] text-start flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <KeyRound className="w-4 h-4 text-[#1565F6] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0B1A33] tabular-nums">
                        {pendingBookings} {t('immo_owner_stays_to_approve', 'séjour(s) à approuver')}
                      </p>
                      <p className="text-[11px] text-[#52637A] truncate">
                        {t('immo_owner_reply_fast', 'Répondez vite aux voyageurs')}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#1565F6] shrink-0 rtl:-scale-x-100" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#E3EAF5] flex items-center justify-between text-[11px] text-[#52637A]">
          <span>{t('immo_owner_fast_response', 'Taux de réponse rapide')}</span>
          <span className="font-bold text-[#0B1A33]">{t('immo_owner_listing_priority', 'Priorité annonces')}</span>
        </div>
      </div>
    </div>
  );
};
