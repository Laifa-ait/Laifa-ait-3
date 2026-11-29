import React from "react";
import { Package, Truck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatPrice } from "../../../../utils/format";
import { ProductImage } from "../../../../components/Product/ProductImage";
import { CartItem } from "../../../../domains/product/product.types";

interface CheckoutParcelGroup {
  items: CartItem[];
  total: number;
  sellerName: string;
  shippingFee?: number;
  itemsCount?: number;
}

interface CheckoutSummaryItemsProps {
  groupedCart: Record<string, CheckoutParcelGroup>;
  getCartItemPrice: (item: CartItem) => number;
}

export const CheckoutSummaryItems: React.FC<CheckoutSummaryItemsProps> = ({
  groupedCart,
  getCartItemPrice,
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const entries = Object.entries(groupedCart);
  const parcelCount = entries.length;
  const isMultiParcel = parcelCount > 1;

  return (
    <div className="space-y-4 max-h-[420px] overflow-y-auto mb-6 pr-1 custom-scrollbar">
      {entries.map(([sellerId, group], idx) => {
        const unitsCount =
          group.itemsCount ??
          group.items.reduce((sum, item) => sum + (item.quantity || 1), 0);
        const parcelShipping = group.shippingFee ?? 0;

        return (
          <div
            key={sellerId}
            className="bg-stone-50/70 rounded-2xl p-4 border border-stone-200/80 space-y-3"
            id={`subpackage-group-${idx}`}
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-stone-200/70">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 bg-zinc-950 text-white text-[10px] font-sans font-bold uppercase tracking-wider rtl:tracking-normal px-2 py-0.5 rounded-md">
                    <Package className="w-3 h-3" />
                    {isAr ? "طرد" : t("checkout.parcel", "Colis")} {idx + 1}
                    {isMultiParcel ? `/${parcelCount}` : ""}
                  </span>
                  <span className="text-xs font-bold text-zinc-900 truncate">
                    {group.sellerName}
                  </span>
                </div>
                {isMultiParcel && (
                  <p className="text-[10px] font-semibold text-amber-800 mt-1 flex items-center gap-1">
                    <Truck className="w-3 h-3 shrink-0" />
                    <span>
                      {isAr
                        ? "يُشحن بشكل مستقل من هذا البائع"
                        : t(
                            "checkout.shipped_independently",
                            "Expédié séparément par ce vendeur"
                          )}
                    </span>
                  </p>
                )}
              </div>
              <span className="text-[11px] font-bold text-stone-500 shrink-0 tabular-nums">
                {unitsCount} {unitsCount > 1 ? (isAr ? "منتجات" : "articles") : (isAr ? "منتج" : "article")}
              </span>
            </div>

            <div className="space-y-3">
              {group.items.map((item, i: number) => (
                <div key={`${item.id}-${item.selectedVariant || ""}-${i}`} className="flex gap-3">
                  <div className="w-13 h-13 rounded-xl bg-white shrink-0 overflow-hidden border border-stone-200/70">
                    <ProductImage src={item.image} alt={item.name} className="w-full h-full" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <p className="text-xs font-bold text-zinc-900 line-clamp-2 leading-tight">
                      {item.name}
                    </p>
                    {item.selectedVariant && (
                      <p className="text-[10px] font-medium text-stone-500 mt-0.5 truncate">
                        {item.selectedVariant}
                      </p>
                    )}
                    <div className="flex justify-between items-center mt-1.5 text-stone-500">
                      <span className="text-[11px] font-semibold">
                        {t("checkout.qty", isAr ? "الكمية:" : "Qté:")} {item.quantity || 1}
                      </span>
                      <span className="text-xs font-sans font-bold text-orange-600 tabular-nums">
                        {formatPrice(getCartItemPrice(item) * (item.quantity || 1))}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2.5 border-t border-stone-200/70 flex items-center justify-between text-[11px] font-semibold text-stone-600">
              <span>
                {isAr ? "التوصيل لهذا الطرد" : t("checkout.parcel_shipping", "Livraison de ce colis")}
              </span>
              <span className="font-bold text-zinc-900 tabular-nums">
                {formatPrice(parcelShipping)}
              </span>
            </div>
            {isMultiParcel && (
              <div className="flex items-center justify-between text-xs font-bold text-zinc-950 bg-white px-3 py-2 rounded-xl border border-stone-200/70">
                <span>
                  {isAr ? "المبلغ عند استلام هذا الطرد" : t("checkout.parcel_cod_total", "À régler à la livraison de ce colis")}
                </span>
                <span className="tabular-nums text-amber-700">
                  {formatPrice(group.total + parcelShipping)}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
