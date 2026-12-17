import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Booking, BookingStatus } from '../../../types/realEstate';
import { Calendar, User, Users, Phone, CheckCircle, XCircle, MessageSquare, Search, ExternalLink, CheckCheck } from 'lucide-react';

interface OwnerBookingsListProps {
  bookings: Booking[];
  isLoading: boolean;
  onUpdateStatus: (bookingId: string, status: BookingStatus) => void;
  onOpenChat: (booking: Booking) => void;
}

type BookingFilter = 'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled';

export const OwnerBookingsList: React.FC<OwnerBookingsListProps> = ({
  bookings,
  isLoading,
  onUpdateStatus,
  onOpenChat,
}) => {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<BookingFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter === 'cancelled') {
        if (b.status !== 'cancelled' && b.status !== 'rejected') return false;
      } else if (statusFilter !== 'all' && b.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${b.travelerName || ''} ${b.propertyTitle || ''} ${b.startDate || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, searchQuery]);

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'pending':
        return <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-[11px] font-bold rounded-full border border-amber-200">{t('immo_status_pending', 'En attente')}</span>;
      case 'confirmed':
        return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-bold rounded-full border border-emerald-200">{t('immo_status_confirmed', 'Confirmé')}</span>;
      case 'cancelled':
      case 'rejected':
        return <span className="px-2.5 py-1 bg-rose-50 text-rose-800 text-[11px] font-bold rounded-full border border-rose-200">{t('immo_status_cancelled', 'Annulé')}</span>;
      case 'completed':
        return <span className="px-2.5 py-1 bg-blue-50 text-blue-800 text-[11px] font-bold rounded-full border border-blue-200">{t('immo_status_completed', 'Terminé')}</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[11px] font-bold rounded-full capitalize">{status}</span>;
    }
  };

  const tabs: { id: BookingFilter; label: string; count: number }[] = [
    { id: 'all', label: t('immo_stays_tab_all', 'Tous'), count: bookings.length },
    { id: 'pending', label: t('immo_owner_kpi_to_validate', 'À valider'), count: bookings.filter((b) => b.status === 'pending').length },
    { id: 'confirmed', label: t('immo_status_confirmed', 'Confirmés'), count: bookings.filter((b) => b.status === 'confirmed').length },
    { id: 'completed', label: t('immo_status_completed', 'Terminés'), count: bookings.filter((b) => b.status === 'completed').length },
    { id: 'cancelled', label: t('immo_bookings_tab_cancelled', 'Annulés'), count: bookings.filter((b) => b.status === 'cancelled' || b.status === 'rejected').length },
  ];

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E3EAF5] pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_owner_bookings_title', 'Réservations de séjours & vacances')}
          </h3>
          <p className="text-xs text-[#52637A]">
            {t('immo_owner_bookings_subtitle', 'Gérez les arrivées des voyageurs, validez les demandes et suivez vos revenus locatifs.')}
          </p>
        </div>
        <span className="px-3 py-1 bg-[#E7F0FD] text-[#1565F6] font-bold text-xs rounded-full self-start sm:self-auto tabular-nums">
          {bookings.length} {t('immo_stays_tab_stays', 'Séjours')}
        </span>
      </div>

      {bookings.length > 0 && (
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
              placeholder={t('immo_bookings_search_placeholder', 'Rechercher un hébergement, lieu...')}
              aria-label={t('immo_bookings_search_placeholder', 'Rechercher un hébergement, lieu...')}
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
      ) : filteredBookings.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7 text-[#1565F6]" />
          </div>
          <h4 className="text-base font-extrabold text-[#0B1A33]">
            {bookings.length === 0
              ? t('immo_bookings_empty_all', 'Aucune réservation de séjour')
              : t('immo_stays_empty_filter_title', 'Aucun résultat pour ce filtre')}
          </h4>
          <p className="text-xs text-[#52637A] max-w-sm mx-auto">
            {bookings.length === 0
              ? t('immo_no_recent_activity_desc', "Vos prochaines réservations de séjours et visites planifiées s'afficheront ici.")
              : t('immo_stays_empty_filter_desc', 'Essayez de modifier votre recherche ou de réinitialiser le statut sélectionné.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredBookings.map((b) => (
            <div
              key={b.id}
              className={`p-4 sm:p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                b.status === 'pending'
                  ? 'bg-amber-50/35 border-amber-200/90'
                  : 'bg-[#F7F9FC] border-[#E3EAF5]'
              }`}
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {getStatusBadge(b.status)}
                  {b.propertyId ? (
                    <Link
                      to={`/immo/property/${b.propertyId}`}
                      className="text-xs font-bold text-[#0B1A33] hover:text-[#1565F6] inline-flex items-center gap-1 transition-colors"
                    >
                      <span>{b.propertyTitle || t('immo_stay_badge', 'Séjour Vacances')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : (
                    <span className="text-xs font-bold text-[#0B1A33]">{b.propertyTitle || t('immo_stay_badge', 'Séjour Vacances')}</span>
                  )}
                  <span className="text-xs font-black text-[#1565F6] bg-[#E7F0FD] px-2.5 py-0.5 rounded-full border border-[#CFE0FB] tabular-nums">
                    {new Intl.NumberFormat('fr-DZ').format(b.totalPriceDZD)} {t('immo_currency', 'DA')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#33465E]">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[#1565F6]" />
                    <span className="tabular-nums">
                      {b.startDate} → {b.endDate} ({b.totalNights} {t('immo_booking_nights_suffix', 'nuit(s)')})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <User className="w-3.5 h-3.5 text-[#1565F6]" />
                    <span>{b.travelerName || 'Olma'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <Users className="w-3.5 h-3.5 text-[#1565F6]" />
                    <span className="tabular-nums">
                      {b.guests?.adults || 1} {t('immo_booking_adults_suffix', 'adulte(s)')}
                      {(b.guests?.children ?? 0) > 0 ? `, ${b.guests?.children} ${t('immo_booking_children_suffix', 'enfant(s)')}` : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E3EAF5]">
                <button
                  type="button"
                  onClick={() => onOpenChat(b)}
                  className="px-3.5 py-2 bg-white hover:bg-[#EDF2FA] border border-[#DDE6F4] text-[#0B1A33] rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#1565F6]" />
                  <span>{t('immo_action_messaging', 'Messagerie')}</span>
                </button>

                {b.travelerPhone && (
                  <a
                    href={`tel:${b.travelerPhone}`}
                    className="p-2 bg-[#EDF2FA] border border-[#DDE6F4] text-[#1565F6] rounded-full hover:bg-[#DDE6F4] transition-colors flex items-center justify-center"
                    title={b.travelerPhone}
                    aria-label={b.travelerPhone}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                )}

                {b.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(b.id, 'confirmed')}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{t('immo_action_accept', 'Accepter')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(b.id, 'rejected')}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-full text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{t('immo_action_decline', 'Refuser')}</span>
                    </button>
                  </>
                )}

                {b.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(b.id, 'completed')}
                    className="px-3.5 py-2 bg-[#0D2B5B] hover:bg-[#153E80] text-white rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{t('immo_action_complete', 'Terminer')}</span>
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
