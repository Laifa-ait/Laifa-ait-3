import React from "react";
import { Package, Store, Truck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SiblingParcelSummary } from "../../types/splitOrder";
import { formatPrice } from "../../utils/format";

interface OrderSiblingParcelsBarProps {
  currentOrderId: string;
  siblingParcels?: SiblingParcelSummary[];
}

export const OrderSiblingParcelsBar: React.FC<OrderSiblingParcelsBarProps> = ({
  currentOrderId,
  siblingParcels,
}) => {
  const navigate = useNavigate();

  if (!siblingParcels || siblingParcels.length <= 1) return null;

  return (
    <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-950">
          <Truck className="w-4 h-4 text-amber-700 shrink-0" />
          <p className="text-xs font-bold">
            Cet achat comporte {siblingParcels.length} colis séparés (expédiés indépendamment par chaque vendeur)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {siblingParcels.map((parcel) => {
          const isCurrent = parcel.id === currentOrderId;
          return (
            <button
              key={parcel.id}
              type="button"
              onClick={() => {
                if (!isCurrent) {
                  navigate(`/dashboard/buyer/order/${parcel.id}`);
                }
              }}
              className={`text-start p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                isCurrent
                  ? "bg-white border-amber-500 ring-2 ring-amber-500/20 shadow-xs"
                  : "bg-white/75 border-stone-200 hover:border-amber-400 hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-zinc-900 text-white">
                  <Package className="w-3 h-3" />
                  Colis {parcel.parcelIndex}/{parcel.parcelCount}
                </span>
                {isCurrent ? (
                  <span className="text-[10px] font-bold text-amber-700">Affiché</span>
                ) : (
                  <span className="text-[10px] font-semibold text-stone-500">Voir →</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 truncate">
                <Store className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">{parcel.sellerName}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-stone-500">
                <span>
                  {parcel.itemsCount} article{parcel.itemsCount > 1 ? "s" : ""}
                </span>
                <span className="font-bold text-zinc-900 tabular-nums">{formatPrice(parcel.total)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
