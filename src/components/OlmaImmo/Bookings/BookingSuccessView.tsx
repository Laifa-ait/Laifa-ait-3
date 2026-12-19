import React from 'react';
import { CheckCircle2, ArrowRight, MessageSquare } from 'lucide-react';

interface BookingSuccessViewProps {
  createdBookingId: string;
  propertyTitle: string;
  startDate: string;
  endDate: string;
  guests: { adults: number; children: number };
  totalPriceDZD: number;
  formatDateLabel: (dateStr: string) => string;
  onGoToMyBookings: () => void;
  onContactOwner: () => void;
}

export const BookingSuccessView: React.FC<BookingSuccessViewProps> = ({
  createdBookingId,
  propertyTitle,
  startDate,
  endDate,
  guests,
  totalPriceDZD,
  formatDateLabel,
  onGoToMyBookings,
  onContactOwner,
}) => {
  return (
    <div className="text-center py-6 space-y-5">
      <div className="w-16 h-16 bg-[#0D2B5B] text-white rounded-2xl flex items-center justify-center mx-auto shadow-md border border-[#173B75]">
        <CheckCircle2 className="w-9 h-9 text-[#93C5FD]" />
      </div>

      <div className="space-y-1">
        <span className="text-[10px] uppercase font-bold tracking-widest text-[#1565F6]">
          Demande transmise
        </span>
        <h3 className="text-xl font-extrabold text-[#0B1A33] tracking-tight">
          Réservation en attente de confirmation
        </h3>
        <p className="text-xs text-[#52637A] max-w-sm mx-auto leading-relaxed">
          Votre demande de séjour pour <strong className="text-[#0B1A33]">{propertyTitle}</strong> a été enregistrée avec succès sous la référence <span className="font-mono font-bold text-[#1565F6]">{createdBookingId}</span>.
        </p>
      </div>

      <div className="bg-white border border-[#E3EAF5] rounded-2xl p-4 text-start space-y-2 text-xs text-[#475870]">
        <div className="flex justify-between font-medium">
          <span>Dates du séjour :</span>
          <span className="font-bold text-[#0B1A33]">{formatDateLabel(startDate)} → {formatDateLabel(endDate)}</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Voyageurs :</span>
          <span className="font-bold text-[#0B1A33]">{guests.adults} adulte{guests.adults > 1 ? 's' : ''} {guests.children > 0 ? `· ${guests.children} enfant${guests.children > 1 ? 's' : ''}` : ''}</span>
        </div>
        <div className="flex justify-between font-bold pt-2 border-t border-[#E3EAF5]">
          <span>Total estimé :</span>
          <span className="text-[#1565F6] text-sm tabular-nums">{totalPriceDZD.toLocaleString('fr-DZ')} DA</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={onGoToMyBookings}
          className="olma-soft-navy-cta w-full py-3 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2 min-h-[44px]"
        >
          <span>Mes séjours</span>
          <ArrowRight className="w-4 h-4 text-[#93C5FD]" />
        </button>

        <button
          type="button"
          onClick={onContactOwner}
          className="w-full py-3 px-4 bg-[#EDF2FA] hover:bg-[#DDE6F4] text-[#0B1A33] rounded-full font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2 min-h-[44px] border border-[#DDE6F4]"
        >
          <MessageSquare className="w-4 h-4 text-[#1565F6]" />
          <span>Contacter l'hôte</span>
        </button>
      </div>
    </div>
  );
};
