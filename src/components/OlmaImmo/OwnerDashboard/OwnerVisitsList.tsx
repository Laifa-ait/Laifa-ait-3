import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { VisitRequest, VisitStatus } from '../../../types/realEstate';
import { Calendar, Clock, User, Phone, CheckCircle, XCircle, MessageSquare, Search, ExternalLink, CheckCheck } from 'lucide-react';

interface OwnerVisitsListProps {
  visits: VisitRequest[];
  isLoading: boolean;
  onUpdateStatus: (visitId: string, status: VisitStatus) => void;
  onOpenChat: (visit: VisitRequest) => void;
}

type VisitFilter = 'all' | 'pending' | 'accepted' | 'completed' | 'declined';

export const OwnerVisitsList: React.FC<OwnerVisitsListProps> = ({
  visits,
  isLoading,
  onUpdateStatus,
  onOpenChat,
}) => {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<VisitFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visits.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (q) {
        const hay = `${v.visitorName || ''} ${v.propertyTitle || ''} ${v.preferredDate || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visits, statusFilter, searchQuery]);

  const getStatusBadge = (status: VisitStatus) => {
    switch (status) {
      case 'pending':
        return <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[11px] font-bold rounded-full border border-amber-200">{t('immo_status_pending', 'En attente')}</span>;
      case 'accepted':
        return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-bold rounded-full border border-emerald-200">{t('immo_status_confirmed', 'Confirmée')}</span>;
      case 'declined':
        return <span className="px-2.5 py-1 bg-rose-50 text-rose-800 text-[11px] font-bold rounded-full border border-rose-200">{t('immo_status_declined', 'Refusée')}</span>;
      case 'completed':
        return <span className="px-2.5 py-1 bg-blue-50 text-blue-800 text-[11px] font-bold rounded-full border border-blue-200">{t('immo_status_completed', 'Effectuée')}</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[11px] font-bold rounded-full capitalize">{status}</span>;
    }
  };

  const tabs: { id: VisitFilter; label: string; count: number }[] = [
    { id: 'all', label: t('immo_stays_tab_all', 'Tous'), count: visits.length },
    { id: 'pending', label: t('immo_status_pending', 'En attente'), count: visits.filter((v) => v.status === 'pending').length },
    { id: 'accepted', label: t('immo_status_confirmed', 'Confirmée'), count: visits.filter((v) => v.status === 'accepted').length },
    { id: 'completed', label: t('immo_status_completed', 'Effectuée'), count: visits.filter((v) => v.status === 'completed').length },
    { id: 'declined', label: t('immo_status_declined', 'Refusée'), count: visits.filter((v) => v.status === 'declined').length },
  ];

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E3EAF5] pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_owner_visits_title', 'Demandes de visites reçues')}
          </h3>
          <p className="text-xs text-[#52637A]">
            {t('immo_owner_visits_subtitle', 'Validez les créneaux proposés par les acquéreurs et locataires intéressés.')}
          </p>
        </div>
        <span className="px-3 py-1 bg-[#E7F0FD] text-[#1565F6] font-bold text-xs rounded-full self-start sm:self-auto tabular-nums">
          {visits.length} {t('immo_stays_tab_visits', 'Visites')}
        </span>
      </div>

      {visits.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {tabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    active ? 'olma-soft-active-pill text-[#1565F6]' : 'olma-soft-raised text-[#475870] hover:text-[#0B1A33]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${active ? 'bg-[#1565F6] text-white' : 'bg-[#EDF2FA] text-[#52637A]'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative md:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B7D94] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('immo_stays_search_placeholder', 'Filtrer par titre ou wilaya...')}
              aria-label={t('immo_stays_search_placeholder', 'Filtrer par titre ou wilaya...')}
              className="w-full ps-8 pe-3 py-2 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-medium text-[#0B1A33] placeholder:text-[#7A8BA3] focus:outline-none focus:border-[#1565F6] focus:bg-white transition-colors"
            />
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 animate-pulse py-2">
          {[1, 2].map((idx) => (
            <div key={idx} className="h-28 rounded-2xl bg-[#EEF3FA]" />
          ))}
        </div>
      ) : filteredVisits.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7 text-[#1565F6]" />
          </div>
          <h4 className="text-base font-extrabold text-[#0B1A33]">
            {visits.length === 0
              ? t('immo_stays_empty_title', 'Aucune réservation pour le moment')
              : t('immo_stays_empty_filter_title', 'Aucun résultat pour ce filtre')}
          </h4>
          <p className="text-xs text-[#52637A] max-w-sm mx-auto">
            {visits.length === 0
              ? t('immo_no_recent_activity_desc', "Vos prochaines réservations de séjours et visites planifiées s'afficheront ici.")
              : t('immo_stays_empty_filter_desc', 'Essayez de modifier votre recherche ou de réinitialiser le statut sélectionné.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredVisits.map((visit) => (
            <div
              key={visit.id}
              className={`p-4 sm:p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                visit.status === 'pending'
                  ? 'bg-amber-50/35 border-amber-200/90'
                  : 'bg-[#F7F9FC] border-[#E3EAF5]'
              }`}
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {getStatusBadge(visit.status)}
                  {visit.propertyId ? (
                    <Link
                      to={`/immo/property/${visit.propertyId}`}
                      className="text-xs font-bold text-[#0B1A33] hover:text-[#1565F6] inline-flex items-center gap-1 transition-colors"
                    >
                      <span>{visit.propertyTitle || t('immo_visit_badge', 'Rendez-vous Visite')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : (
                    <span className="text-xs font-bold text-[#0B1A33]">{visit.propertyTitle || t('immo_visit_badge', 'Rendez-vous Visite')}</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#33465E]">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[#1565F6]" />
                    <span className="tabular-nums">{visit.preferredDate}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#1565F6]" />
                    <span>{visit.timeSlot || '—'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <User className="w-3.5 h-3.5 text-[#1565F6]" />
                    <span>{visit.visitorName}</span>
                  </div>
                </div>

                {visit.visitorNotes && (
                  <p className="text-xs text-[#52637A] italic bg-white p-2.5 rounded-xl border border-[#E3EAF5]">
                    "{visit.visitorNotes}"
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E3EAF5]">
                <button
                  type="button"
                  onClick={() => onOpenChat(visit)}
                  className="px-3.5 py-2 bg-white hover:bg-[#EDF2FA] border border-[#DDE6F4] text-[#0B1A33] rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#1565F6]" />
                  <span>{t('immo_action_messaging', 'Messagerie')}</span>
                </button>

                {visit.visitorPhone && (
                  <a
                    href={`tel:${visit.visitorPhone}`}
                    className="p-2 bg-[#EDF2FA] border border-[#DDE6F4] text-[#1565F6] rounded-full hover:bg-[#DDE6F4] transition-colors flex items-center justify-center"
                    title={visit.visitorPhone}
                    aria-label={visit.visitorPhone}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                )}

                {visit.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(visit.id, 'accepted')}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{t('immo_action_accept', 'Accepter')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(visit.id, 'declined')}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-full text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{t('immo_action_decline', 'Refuser')}</span>
                    </button>
                  </>
                )}

                {visit.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(visit.id, 'completed')}
                    className="px-3.5 py-2 bg-[#0D2B5B] hover:bg-[#153E80] text-white rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{t('immo_action_mark_done', 'Marquer effectuée')}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
