import React from "react";
import { Package, Store, Truck, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PlacedSubOrderSummary } from "../../../../types/splitOrder";
import { formatPrice } from "../../../../utils/format";

interface CheckoutSuccessParcelsListProps {
  subOrders: PlacedSubOrderSummary[];
}

export const CheckoutSuccessParcelsList: React.FC<CheckoutSuccessParcelsListProps> = ({
  subOrders,
}) => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const isAr = i18n.language === "ar";

  if (!subOrders || subOrders.length <= 1) return null;

  return (
    <div className="space-y-3 pt-2 text-start">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold font-sans text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
          <Truck className="w-4 h-4 text-amber-600" />
          <span>
            {isAr
              ? `تفاصيل طرودك المنفصلة (${subOrders.length})`
              : `Détail de vos ${subOrders.length} colis séparés`}
          </span>
        </h4>
        <span className="text-[11px] font-semibold text-zinc-500">
          {isAr ? "توصيل مستقل لكل بائع" : "1 vendeur = 1 colis indépendant"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {subOrders.map((parcel, idx) => (
          <div
            key={parcel.orderId}
            className="rounded-xl border border-zinc-200/90 bg-zinc-50/70 p-4 flex flex-col justify-between gap-3"
            id={`success-parcel-card-${idx}`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950 text-white text-[10px] font-bold uppercase tracking-wider">
                  <Package className="w-3 h-3" />
                  {isAr ? "طرد" : "Colis"} {parcel.parcelIndex || idx + 1}/{parcel.parcelCount || subOrders.length}
                </span>
                <span className="font-mono text-[11px] font-bold text-zinc-600">
                  #{parcel.orderId.slice(0, 8).toUpperCase()}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                <Store className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">{parcel.sellerName}</span>
              </div>

              <ul className="space-y-1 text-[11px] text-zinc-600">
                {parcel.items.map((item, iIdx) => (
                  <li key={`${item.id}-${iIdx}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-semibold text-zinc-800 shrink-0 tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2.5 border-t border-zinc-200/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>{isAr ? "التوصيل" : "Livraison"}</span>
                <span className="font-semibold text-zinc-800 tabular-nums">
                  {formatPrice(parcel.shippingTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-black text-zinc-950">
                <span>{isAr ? "الدفع عند الاستلام" : "À régler à ce livreur"}</span>
                <span className="text-amber-700 tabular-nums">{formatPrice(parcel.codAmount)}</span>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/dashboard/buyer/order/${parcel.orderId}`)}
                className="w-full mt-1 py-2 px-3 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-900 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isAr ? "تتبع هذا الطرد" : "Suivre ce colis"}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
