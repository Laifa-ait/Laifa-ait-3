import React, { useState } from 'react';
import { X, ShieldCheck, ArrowRight, Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiPost } from '../../lib/api';
import toast from 'react-hot-toast';
import { BookingSuccessView } from './Bookings/BookingSuccessView';

interface BookingMessagingContext {
  type: string;
  recipientId?: string;
  recipientName?: string;
  propertyId?: string;
  propertyTitle?: string;
  [key: string]: unknown;
}

interface BookingRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyTitle: string;
  propertyLocation?: string;
  propertyImage?: string;
  ownerId?: string;
  bookingSummary: {
    startDate: string;
    endDate: string;
    totalNights: number;
    guests: { adults: number; children: number };
    subtotal: number;
    cleaningFee: number;
    serviceFee: number;
    totalPriceDZD: number;
  };
  onOpenMessaging?: (context: BookingMessagingContext) => void;
}

export const BookingRequestModal: React.FC<BookingRequestModalProps> = ({
  isOpen,
  onClose,
  propertyId,
  propertyTitle,
  propertyLocation = 'Algérie',
  propertyImage,
  ownerId,
  bookingSummary,
  onOpenMessaging,
}) => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const { startDate, endDate, totalNights, guests, subtotal, cleaningFee, serviceFee, totalPriceDZD } = bookingSummary;

  const formatDateLabel = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await apiPost<{ success: boolean; data?: { id: string }; error?: string }>(
        '/api/v1/real-estate/bookings',
        {
          propertyId,
          startDate,
          endDate,
          guests,
        }
      );

      if (response.success && response.data) {
        setCreatedBookingId(response.data.id);
        toast.success('Demande de réservation envoyée !');
      } else {
        toast.error(response.error || 'Erreur lors de la réservation.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur réseau';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContactOwner = () => {
    onClose();
    if (onOpenMessaging && ownerId) {
      onOpenMessaging({
        recipientId: ownerId,
        type: 'REAL_ESTATE_INQUIRY',
        context: {
          propertyId,
          referenceTitle: propertyTitle,
          referenceImage: propertyImage,
          referencePriceDZD: totalPriceDZD,
        },
      });
    }
  };

  const handleGoToMyBookings = () => {
    onClose();
    navigate('/immo/profile?tab=stays');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1A33]/65 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#F7F9FC] rounded-[26px] max-w-lg w-full p-6 shadow-2xl border border-[#DDE6F4] relative animate-scale-up font-sans">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[#52637A] hover:text-[#0B1A33] p-2 rounded-full hover:bg-[#EDF2FA] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {createdBookingId ? (
          <BookingSuccessView
            createdBookingId={createdBookingId}
            propertyTitle={propertyTitle}
            startDate={startDate}
            endDate={endDate}
            guests={guests}
            totalPriceDZD={totalPriceDZD}
            formatDateLabel={formatDateLabel}
            onGoToMyBookings={handleGoToMyBookings}
            onContactOwner={handleContactOwner}
          />
        ) : (
          <form onSubmit={handleSubmitBooking} className="space-y-5">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#52637A] flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Récapitulatif de votre séjour
              </span>
              <h3 className="text-xl font-extrabold text-[#0B1A33] tracking-tight">
                Confirmer la réservation
              </h3>
            </div>

            {/* Property Summary Header */}
            <div className="bg-white border border-[#E3EAF5] rounded-2xl p-3.5 flex items-center gap-3">
              {propertyImage ? (
                <img loading="lazy" decoding="async" src={propertyImage} alt={propertyTitle} className="w-14 h-14 rounded-2xl object-cover border border-[#E3EAF5] shrink-0" />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-[#E7F0FD] border border-[#CFE0FB] flex items-center justify-center text-[#1565F6] shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-[#0B1A33] truncate">{propertyTitle}</h4>
                <p className="text-xs text-[#52637A] font-medium">{propertyLocation}</p>
              </div>
            </div>

            {/* Dates & Guests Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white border border-[#E3EAF5] rounded-2xl p-3">
                <span className="text-[10px] uppercase font-bold text-[#52637A] block">Dates</span>
                <span className="font-bold text-[#0B1A33] block mt-0.5">{formatDateLabel(startDate)}</span>
                <span className="text-[11px] text-[#52637A] font-medium">au {formatDateLabel(endDate)} ({totalNights} nuit{totalNights > 1 ? 's' : ''})</span>
              </div>

              <div className="bg-white border border-[#E3EAF5] rounded-2xl p-3">
                <span className="text-[10px] uppercase font-bold text-[#52637A] block">Voyageurs</span>
                <span className="font-bold text-[#0B1A33] block mt-0.5">
                  {guests.adults} adulte{guests.adults > 1 ? 's' : ''}
                </span>
                <span className="text-[11px] text-[#52637A] font-medium">
                  {guests.children > 0 ? `${guests.children} enfant${guests.children > 1 ? 's' : ''}` : 'Aucun enfant'}
                </span>
              </div>
            </div>

            {/* Detailed Price Calculation Box */}
            <div className="bg-white border border-[#E3EAF5] rounded-2xl p-4 space-y-2 text-xs text-[#33465E]">
              <div className="flex justify-between">
                <span>Prix du séjour ({totalNights} nuit{totalNights > 1 ? 's' : ''})</span>
                <span className="font-semibold tabular-nums">{subtotal.toLocaleString('fr-DZ')} DA</span>
              </div>

              <div className="flex justify-between">
                <span>Frais de ménage</span>
                <span className="font-semibold tabular-nums">{cleaningFee.toLocaleString('fr-DZ')} DA</span>
              </div>

              <div className="flex justify-between">
                <span>Frais de service Olma</span>
                <span className="font-semibold tabular-nums">{serviceFee.toLocaleString('fr-DZ')} DA</span>
              </div>

              <div className="pt-2 border-t border-[#E3EAF5] flex justify-between text-base font-extrabold text-[#0B1A33]">
                <span>Total</span>
                <span className="text-[#1565F6] tabular-nums">{totalPriceDZD.toLocaleString('fr-DZ')} DA</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="olma-soft-navy-cta w-full py-3.5 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 min-h-[48px] flex items-center justify-center gap-2"
            >
              <span>{isSubmitting ? 'Transmission de la demande...' : 'Envoyer la demande de réservation'}</span>
              <ArrowRight className="w-4 h-4 text-[#93C5FD]" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
