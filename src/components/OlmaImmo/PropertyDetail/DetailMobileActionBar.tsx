import React from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Calendar, Phone } from 'lucide-react';
import { PublicPropertyDTO, PublicOwnerProfile } from '../../../types/realEstate';
import { formatDZD } from '../../../utils/format';

interface DetailMobileActionBarProps {
  property: PublicPropertyDTO;
  ownerProfile: PublicOwnerProfile | null;
  onOpenVisitModal: () => void;
  onOpenBookingModal: () => void;
  onOpenDirectChat: () => void;
}

export const DetailMobileActionBar: React.FC<DetailMobileActionBarProps> = ({
  property,
  ownerProfile: _ownerProfile,
  onOpenVisitModal,
  onOpenBookingModal,
  onOpenDirectChat,
}) => {
  const { t } = useTranslation();
  const isShortTerm = property.listingType === 'rent_short';
  const contactPhone = property.contactPhone;

  return (
    <aside
      aria-label={t('immo_action_bar_aria', 'Actions rapides pour cette annonce')}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE5F2] px-4 py-3 shadow-[0_-6px_20px_rgba(13,43,91,0.08)] flex items-center justify-between gap-3 safe-bottom"
    >
      <div className="flex flex-col min-w-0">
        <span className="text-[10px] uppercase font-bold tracking-wider text-[#52637A]">
          {property.listingType === 'sale' ? t('sale_price', 'Prix de vente') : t('rent_price', 'Loyer')}
        </span>
        <div className="flex items-baseline gap-1">
          <span className="text-base font-extrabold text-[#1565F6] truncate tabular-nums">
            {formatDZD(property.price)}
          </span>
          {property.pricePeriod && (
            <span className="text-[10.5px] text-[#52637A] font-medium">
              /{property.pricePeriod === 'month' ? t('period_month', 'mois') : property.pricePeriod === 'night' ? t('period_night', 'nuit') : property.pricePeriod}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {contactPhone && (
          <a
            href={`tel:${contactPhone}`}
            aria-label={t('immo_action_call_contact_aria', 'Appeler le contact au {{phone}}', { phone: contactPhone })}
            className="p-2.5 rounded-full bg-[#EDF2FA] hover:bg-[#E7F0FD] text-[#0D2B5B] border border-white transition-colors active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
          >
            <Phone className="w-4 h-4 text-[#1565F6]" />
          </a>
        )}

        <button
          type="button"
          onClick={onOpenDirectChat}
          aria-label={t('immo_action_msg_owner_aria', 'Envoyer un message au propriétaire')}
          className="p-2.5 rounded-full bg-[#EDF2FA] hover:bg-[#E7F0FD] text-[#0D2B5B] border border-white transition-colors active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#1565F6]" />
        </button>

        {isShortTerm ? (
          <button
            type="button"
            onClick={onOpenBookingModal}
            className="olma-soft-navy-cta px-4 py-2.5 text-white rounded-full text-xs font-bold transition-[transform,box-shadow] flex items-center gap-1.5 active:scale-95 cursor-pointer min-h-[44px]"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{t('immo_action_book', 'Réserver')}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenVisitModal}
            className="olma-soft-navy-cta px-4 py-2.5 text-white rounded-full text-xs font-bold transition-[transform,box-shadow] flex items-center gap-1.5 active:scale-95 cursor-pointer min-h-[44px]"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{t('immo_action_plan_visit', 'Planifier visite')}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
