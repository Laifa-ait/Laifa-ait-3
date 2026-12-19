import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Sparkles, ShieldCheck } from 'lucide-react';
import { apiGet } from '../../lib/api';
import { ShortTermBookingGuestsSelector } from './ShortTermBookingGuestsSelector';
import { ShortTermBookingPriceBreakdown } from './ShortTermBookingPriceBreakdown';
import { ShortTermBookingGrid } from './ShortTermBookingGrid';
import { checkDateDisabled, resolveDateSelection } from './calendarDateHelpers';
import { safeLogger } from "../../utils/logger";

export interface UnavailableRange {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  status: 'RESERVED' | 'PENDING' | 'BLOCKED';
}

export interface AvailabilityResponse {
  success: boolean;
  propertyId: string;
  nightlyPrice: number;
  listingType: string;
  cleaningFee: number;
  serviceFee: number;
  currency: string;
  unavailableRanges: UnavailableRange[];
}

interface ShortTermBookingCalendarProps {
  propertyId: string;
  nightlyPrice: number;
  cleaningFee?: number;
  serviceFee?: number;
  onSelectBooking: (bookingData: {
    startDate: string;
    endDate: string;
    totalNights: number;
    guests: { adults: number; children: number };
    subtotal: number;
    cleaningFee: number;
    serviceFee: number;
    totalPriceDZD: number;
  }) => void;
}

export const ShortTermBookingCalendar: React.FC<ShortTermBookingCalendarProps> = ({
  propertyId,
  nightlyPrice,
  cleaningFee = 10000,
  serviceFee = 5000,
  onSelectBooking,
}) => {
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const [currentMonth, setCurrentMonth] = useState<Date>(new Date(today.getFullYear(), today.getMonth(), 1));
  const [unavailableRanges, setUnavailableRanges] = useState<UnavailableRange[]>([]);

  // Selection states
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [hoverDate, setHoverDate] = useState<string>('');

  // Guests states
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(1);

  useEffect(() => {
    let isMounted = true;
    const fetchAvailability = async () => {
      try {
        const res = await apiGet<AvailabilityResponse>(
          `/api/v1/real-estate/properties/${propertyId}/availability`
        );
        if (isMounted && res.success && res.unavailableRanges) {
          setUnavailableRanges(res.unavailableRanges);
        }
      } catch (err) {
        safeLogger.error('Failed to fetch property availability:', { err: err });
      }
    };

    fetchAvailability();
    return () => { isMounted = false; };
  }, [propertyId]);

  const isDateDisabled = (dateStr: string) => checkDateDisabled(dateStr, todayStr, unavailableRanges);

  const handleDateClick = (dateStr: string) => {
    const { newStartDate, newEndDate } = resolveDateSelection(dateStr, startDate, endDate, isDateDisabled);
    setStartDate(newStartDate);
    setEndDate(newEndDate);
  };

  const prevMonth = () => {
    const prev = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
    const minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    if (prev >= minMonth) setCurrentMonth(prev);
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  let totalNights = 0;
  if (startDate && endDate) {
    const s = new Date(startDate);
    const e = new Date(endDate);
    totalNights = Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
  }

  const subtotal = totalNights * nightlyPrice;
  const totalPriceDZD = totalNights > 0 ? subtotal + cleaningFee + serviceFee : 0;

  const handleConfirmReservation = () => {
    if (!startDate || !endDate) return;
    onSelectBooking({
      startDate,
      endDate,
      totalNights,
      guests: { adults, children },
      subtotal,
      cleaningFee,
      serviceFee,
      totalPriceDZD,
    });
  };

  return (
    <div className="olma-soft-card rounded-[24px] p-5 space-y-5 font-sans">
      {/* Header Price Banner */}
      <div className="flex items-baseline justify-between pb-4 border-b border-[#E3EAF5]">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-[#1565F6] tabular-nums">
              {nightlyPrice.toLocaleString('fr-DZ')} DA
            </span>
            <span className="text-xs font-semibold text-[#52637A]">/ nuit</span>
          </div>
          <p className="text-[11px] text-[#475870] font-semibold mt-0.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#1565F6]" />
            Séjour de courte durée
          </p>
        </div>

        <div className="text-end">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E7F0FD] text-[#1565F6] text-[11px] font-bold rounded-full border border-[#CFE0FB]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1565F6]" />
            Garantie Olma
          </span>
        </div>
      </div>

      {/* Date Range Display Box */}
      <div className="grid grid-cols-2 gap-2 bg-[#F7F9FC] border border-[#E3EAF5] rounded-2xl p-2.5">
        <div className="px-2">
          <span className="block text-[10px] uppercase tracking-wider font-bold text-[#52637A]">Arrivée</span>
          <span className="text-xs font-bold text-[#0B1A33]">
            {startDate ? new Date(startDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Choisir la date'}
          </span>
        </div>
        <div className="px-2 border-s border-[#E3EAF5]">
          <span className="block text-[10px] uppercase tracking-wider font-bold text-[#52637A]">Départ</span>
          <span className="text-xs font-bold text-[#0B1A33]">
            {endDate ? new Date(endDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Choisir la date'}
          </span>
        </div>
      </div>

      {/* Calendar Grid Section */}
      <ShortTermBookingGrid
        currentMonth={currentMonth}
        today={today}
        todayStr={todayStr}
        startDate={startDate}
        endDate={endDate}
        hoverDate={hoverDate}
        setHoverDate={setHoverDate}
        isDateDisabled={isDateDisabled}
        handleDateClick={handleDateClick}
        prevMonth={prevMonth}
        nextMonth={nextMonth}
      />

      {/* Guests Selector */}
      <ShortTermBookingGuestsSelector
        adults={adults}
        setAdults={setAdults}
        childrenCount={children}
        setChildrenCount={setChildren}
      />

      {/* Pricing Breakdown */}
      {startDate && endDate && totalNights > 0 && (
        <ShortTermBookingPriceBreakdown
          nightlyPrice={nightlyPrice}
          totalNights={totalNights}
          subtotal={subtotal}
          cleaningFee={cleaningFee}
          serviceFee={serviceFee}
          totalPriceDZD={totalPriceDZD}
        />
      )}

      {/* Reservation Button */}
      <button
        type="button"
        disabled={!startDate || !endDate || totalNights <= 0}
        onClick={handleConfirmReservation}
        className="olma-soft-navy-cta w-full py-3.5 px-4 rounded-full font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] flex items-center justify-center gap-2"
      >
        <CalendarIcon className="w-4 h-4 text-[#93C5FD]" />
        <span>
          {!startDate ? 'Choisir vos dates' : !endDate ? 'Choisir la date de départ' : 'Vérifier & Réserver'}
        </span>
      </button>

      <p className="text-[10px] text-center text-[#52637A] font-medium">
        Aucun montant n'est débité immédiatement. La demande est soumise à la confirmation du propriétaire.
      </p>
    </div>
  );
};
