import React from "react";
import { ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { formatPrice } from "../../utils/format";

interface CartDrawerFooterProps {
  totalPrice: number;
  onClose: () => void;
}

export const CartDrawerFooter: React.FC<CartDrawerFooterProps> = ({
  totalPrice,
  onClose,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleCheckout = () => {
    onClose();
    navigate("/checkout");
  };

  return (
    <div className="p-4 sm:p-5 border-t border-[#E5E2DC] bg-white space-y-3.5 shadow-[0_-10px_25px_rgba(20,20,20,0.06)] shrink-0 z-30">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold text-[#78716C] uppercase tracking-wider block">
            {t("Total du panier", "Total du panier")}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#141414] mt-0.5">
            <Truck className="w-3.5 h-3.5 text-[#9F1239]" />
            <span>{t("Livraison 69 Wilayas", "Livraison 69 Wilayas")}</span>
          </span>
        </div>
        <div className="text-right">
          <span className="text-2xl sm:text-3xl font-sans font-extrabold text-[#141414] tracking-tight tabular-nums block">
            {formatPrice(totalPrice)}
          </span>
          <span className="text-[10px] text-[#78716C] font-medium block">
            {t("TVA & frais calculés à l'étape suivante", "TVA & frais calculés à l'étape suivante")}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleCheckout}
        className="w-full py-3.5 px-5 rounded-2xl bg-[#141414] hover:bg-[#262626] text-white font-extrabold text-sm sm:text-base shadow-md active:scale-[0.98] transition-all duration-200 flex items-center justify-between cursor-pointer border-none group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-[#FDA4AF]" />
          </div>
          <span className="tracking-tight text-white font-extrabold">
            {t("Commander maintenant", "Commander maintenant")}
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-[#9F1239] group-hover:bg-[#BE123C] text-white px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold tabular-nums transition-colors">
          <span>{formatPrice(totalPrice)}</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform rtl:rotate-180" />
        </div>
      </button>

      <div className="flex items-center justify-between pt-1 px-1 text-[11px] text-[#57534E] font-medium">
        <span className="flex items-center gap-1 text-[#141414]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#9F1239]" />
          <span>{t("Paiement sécurisé à la livraison", "Paiement sécurisé à la livraison")}</span>
        </span>

        <button
          type="button"
          onClick={onClose}
          className="text-[#57534E] hover:text-[#9F1239] font-semibold underline underline-offset-2 transition-colors cursor-pointer bg-transparent border-none p-0"
        >
          {t("Continuer mes achats", "Continuer mes achats")}
        </button>
      </div>
    </div>
  );
};
