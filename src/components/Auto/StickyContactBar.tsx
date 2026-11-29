import React from "react";
import { Phone, MessageSquare } from "lucide-react";
import { formatPriceDZD, formatPriceMillions } from "../../domains/auto/auto.utils";

export interface StickyContactBarProps {
  price: number;
  priceTypeLabel: string;
  onOpenContact: () => void;
}

export const StickyContactBar: React.FC<StickyContactBarProps> = ({
  price,
  priceTypeLabel,
  onOpenContact,
}) => {
  return (
    <div className="md:hidden fixed bottom-16 left-0 right-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E2E5EB] px-4 py-2.5 shadow-[0_-4px_20px_rgba(17,19,23,0.08)]">
      <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
        <div className="min-w-0 tabular-nums">
          <div className="text-base font-black text-[#111317] truncate">
            {formatPriceMillions(price)}
          </div>
          <span className="text-[11px] font-semibold text-[#5B6270] block truncate">
            {formatPriceDZD(price)} · {priceTypeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenContact}
            className="h-10 px-3.5 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-extrabold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border-none"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Appeler</span>
          </button>
          <button
            type="button"
            onClick={onOpenContact}
            className="h-10 px-3.5 bg-[#111317] hover:bg-[#1D2129] text-white text-xs font-extrabold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border-none"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Message</span>
          </button>
        </div>
      </div>
    </div>
  );
};
