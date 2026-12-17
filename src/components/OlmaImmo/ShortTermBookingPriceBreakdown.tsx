import React from 'react';

interface ShortTermBookingPriceBreakdownProps {
  nightlyPrice: number;
  totalNights: number;
  subtotal: number;
  cleaningFee: number;
  serviceFee: number;
  totalPriceDZD: number;
}

export const ShortTermBookingPriceBreakdown: React.FC<ShortTermBookingPriceBreakdownProps> = ({
  nightlyPrice,
  totalNights,
  subtotal,
  cleaningFee,
  serviceFee,
  totalPriceDZD,
}) => {
  return (
    <div className="bg-[#F7F9FC] border border-[#E3EAF5] rounded-2xl p-4 space-y-2 text-xs text-[#33465E] animate-fade-in">
      <div className="flex justify-between">
        <span>
          {nightlyPrice.toLocaleString('fr-DZ')} DA × {totalNights} nuit{totalNights > 1 ? 's' : ''}
        </span>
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

      <div className="pt-2 border-t border-[#E3EAF5] flex justify-between text-sm font-extrabold text-[#0B1A33]">
        <span>Total</span>
        <span className="text-base text-[#1565F6] tabular-nums">{totalPriceDZD.toLocaleString('fr-DZ')} DA</span>
      </div>
    </div>
  );
};
