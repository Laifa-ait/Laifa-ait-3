import React from 'react';
import { MapPin, Building2, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export interface UnifiedStayItem {
  id: string;
  propertyId: string;
  propertyTitle: string;
  wilaya: string;
  commune: string;
  type: 'stay' | 'visit';
  date: string;
  status: string;
  price?: number;
  imageUrl?: string;
}

interface ProfileStayCardProps {
  item: UnifiedStayItem;
}

export const ProfileStayCard: React.FC<ProfileStayCardProps> = ({ item }) => {
  const { t } = useTranslation();

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
      case 'accepted':
        return (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t('immo_status_confirmed', 'Confirmé')}</span>
          </span>
        );
      case 'pending':
        return (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('immo_status_pending', 'En attente')}</span>
          </span>
        );
      case 'completed':
        return (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t('immo_status_completed', 'Terminé')}</span>
          </span>
        );
      case 'cancelled':
      case 'rejected':
      case 'declined':
        return (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-700">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{t('immo_status_cancelled', 'Annulé')}</span>
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-semibold text-stone-600 capitalize">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="p-3.5 rounded-2xl border border-[#E3EAF5] hover:border-[#BFD5FA] bg-[#F7F9FC] hover:bg-white transition-colors flex flex-col sm:flex-row items-start sm:items-center gap-3.5 group">
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.propertyTitle}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = '/images/immo-property-placeholder.svg';
            }
          }}
          className="w-full sm:w-24 h-20 rounded-xl object-cover object-center shrink-0 border border-[#E3EAF5] bg-[#E8EFF8]"
        />
      ) : (
        <div className="w-full sm:w-24 h-20 rounded-xl bg-[#EDF2FA] flex items-center justify-center text-[#52637A] shrink-0">
          <Building2 className="w-7 h-7" />
        </div>
      )}

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
              item.type === 'stay'
                ? 'bg-[#E7F0FD] text-[#1565F6] border border-[#CFE0FB]'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            {item.type === 'stay'
              ? t('immo_stay_badge', 'Séjour Vacances')
              : t('immo_visit_badge', 'Rendez-vous Visite')}
          </span>
          {renderStatusBadge(item.status)}
        </div>

        <Link
          to={`/immo/property/${item.propertyId}`}
          className="text-sm font-bold text-[#0B1A33] group-hover:text-[#1565F6] truncate block hover:underline"
        >
          {item.propertyTitle}
        </Link>

        <div className="flex items-center gap-3 text-xs text-[#52637A]">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#1565F6] shrink-0" />
            <span>{item.commune ? `${item.commune}, ` : ''}{item.wilaya}</span>
          </span>
          <span className="flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#52637A] shrink-0" />
            <span>{item.date}</span>
          </span>
        </div>
      </div>

      {typeof item.price === 'number' && (
        <div className="text-end sm:border-s sm:border-[#E3EAF5] sm:ps-4 self-end sm:self-center">
          <p className="text-[10px] text-[#52637A] font-bold uppercase">
            {t('immo_amount_label', 'Montant')}
          </p>
          <p className="text-sm font-extrabold text-[#1565F6] tabular-nums">
            {item.price.toLocaleString()} {t('immo_currency', 'DA')}
          </p>
        </div>
      )}
    </div>
  );
};
