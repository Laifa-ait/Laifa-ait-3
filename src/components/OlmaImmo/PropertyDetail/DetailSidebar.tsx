import React from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Phone, MessageSquare } from 'lucide-react';
import { PublicPropertyDTO, PublicOwnerProfile } from '../../../types/realEstate';
import { OwnerTrustCard } from '../OwnerTrustCard';
import { ShortTermBookingCalendar } from '../ShortTermBookingCalendar';
import { PropertyPrice } from '../primitives/PropertyPrice';

export interface BookingSummaryData {
  startDate: string;
  endDate: string;
  totalNights: number;
  guests: { adults: number; children: number };
  subtotal: number;
  cleaningFee: number;
  serviceFee: number;
  totalPriceDZD: number;
  [key: string]: unknown;
}

interface DetailSidebarProps {
  property: PublicPropertyDTO;
  ownerProfile: PublicOwnerProfile | null;
  isOwnerLoading: boolean;
  ownerError: boolean;
  onOpenVisitModal: () => void;
  onOpenBookingModal: () => void;
  onOpenDirectChat: () => void;
  onBookingSummaryChange: (summary: BookingSummaryData) => void;
}

export const DetailSidebar: React.FC<DetailSidebarProps> = ({
  property,
  ownerProfile,
  isOwnerLoading,
  ownerError,
  onOpenVisitModal,
  onOpenBookingModal,
  onOpenDirectChat,
  onBookingSummaryChange,
}) => {
  const { t } = useTranslation();
  const isShortTerm = property.listingType === 'rent_short' || (property.listingType as string) === 'short_term';

  return (
    <div className="space-y-6 sticky top-24">
      {/* Short Term Booking Widget (Desktop only to prevent mobile duplication) */}
      {isShortTerm ? (
        <div className="hidden lg:block olma-soft-card rounded-[24px] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-[#E8EFF8]">
            <PropertyPrice
              price={property.price}
              period="night"
              listingType={property.listingType}
              size="lg"
              variant="mineral"
            />
            <span className="px-3 py-1 bg-[#EAF8F1] text-[#0F7A4D] font-bold text-xs rounded-full">
              {t('immo_sidebar_direct_booking', 'Réservation directe')}
            </span>
          </div>

          <ShortTermBookingCalendar
            propertyId={property.id}
            nightlyPrice={property.price}
            cleaningFee={property.cleaningFee || 10000}
            serviceFee={property.serviceFee || 5000}
            onSelectBooking={onBookingSummaryChange}
          />

          <button
            type="button"
            onClick={onOpenBookingModal}
            className="olma-soft-navy-cta w-full py-3.5 px-6 text-white font-bold text-xs rounded-full transition-[transform,box-shadow] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-white" />
            <span>{t('immo_sidebar_booking_request', 'Demande de réservation')}</span>
          </button>

          <p className="text-[11px] text-[#52637A] text-center font-medium">
            {t('immo_sidebar_short_term_disclaimer', "Règlement direct lors de l'arrivée ou selon accord avec l'hôte. Aucun prélèvement bancaire en ligne sur Olmart.")}
          </p>
        </div>
      ) : (
        <div className="hidden lg:block olma-soft-card rounded-[24px] p-5 space-y-4">
          <div className="space-y-1 pb-3.5 border-b border-[#E8EFF8]">
            <span className="text-[11px] uppercase tracking-wider font-bold text-[#52637A]">
              {t('immo_sidebar_direct_contact', 'Mise en relation directe')}
            </span>
            <div>
              <PropertyPrice
                price={property.price}
                period={property.pricePeriod}
                listingType={property.listingType}
                size="lg"
                variant="mineral"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenVisitModal}
            className="olma-soft-navy-cta w-full py-3.5 px-5 text-white font-bold text-xs rounded-full transition-[transform,box-shadow] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-white" />
            <span>{t('immo_action_plan_visit', 'Planifier une visite')}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            {property.contactPhone ? (
              <a
                href={`tel:${property.contactPhone}`}
                className="py-2.5 px-3 bg-[#E7F0FD] hover:bg-[#D8E7FC] text-[#1565F6] font-bold text-xs rounded-full flex items-center justify-center gap-1.5 transition-colors text-center"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{t('immo_action_call', 'Appeler')}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenDirectChat}
                className="py-2.5 px-3 bg-[#E7F0FD] hover:bg-[#D8E7FC] text-[#1565F6] font-bold text-xs rounded-full flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t('immo_action_message', 'Message')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenDirectChat}
              className="py-2.5 px-3 bg-[#EDF2FA] hover:bg-[#E2EBF8] text-[#0D2B5B] font-bold text-xs rounded-full flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#1565F6]" />
              <span>{t('immo_sidebar_message_olmart', 'Message Olmart')}</span>
            </button>
          </div>

          <p className="text-[11px] text-[#52637A] text-center font-medium pt-1">
            {t('immo_sidebar_legal_disclaimer', "Les transactions immobilières s'effectuent par acte notarié ou bail légal. Olmart ne perçoit aucun paiement de loyer ou de vente en ligne.")}
          </p>
        </div>
      )}

      {/* Owner / Host Profile Card */}
      <OwnerTrustCard
        owner={ownerProfile}
        isLoading={isOwnerLoading}
        error={ownerError}
      />
    </div>
  );
};
