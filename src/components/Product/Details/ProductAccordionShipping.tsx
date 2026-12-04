import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { Truck, ChevronDown, MapPin, Clock, RotateCcw } from "lucide-react";
import { Product } from "../../../domains/product/product.types";
import { Shop } from "../../../domains/seller/shop.types";
import { formatPrice } from "../../../utils/format";

export interface ProductAccordionShippingProps {
  product: Product;
  shop: Shop | null;
  isOpen: boolean;
  onToggle: () => void;
}

export const ProductAccordionShipping: React.FC<ProductAccordionShippingProps> = ({
  product,
  shop,
  isOpen,
  onToggle,
}) => {
  const { t } = useTranslation();

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between py-4 text-start font-bold text-xs uppercase tracking-wider text-[#141414] hover:text-[#9F1239] transition-colors cursor-pointer border-none bg-transparent"
      >
        <span className="flex items-center gap-2.5">
          <Truck className="w-4 h-4 text-[#9F1239]" />
          <span>
            {t("product.details.shipping_returns", { defaultValue: "Livraison & Retours" })}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#8C8881] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#141414]" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pb-4 pt-1 space-y-2.5 text-xs text-[#63605B] divide-y divide-[#F0EDE7]">
              <div className="pt-1">
                <p className="font-bold text-[#141414]">
                  {t("product.details.delivery_69_title", {
                    defaultValue: "Livraison 69 Wilayas",
                  })}
                </p>
                <p className="text-xs text-[#63605B] mt-0.5 tabular-nums">
                  {product.deliveryPrice !== undefined && product.deliveryPrice !== null
                    ? Number(product.deliveryPrice) === 0
                      ? t("product.details.free_shipping", {
                          defaultValue: "Livraison gratuite offerte",
                        })
                      : `${t("product.details.estimated_shipping", {
                          defaultValue: "Frais de livraison estimés",
                        })} : ${formatPrice(Number(product.deliveryPrice))}`
                    : t("product.details.cod_desc", {
                        defaultValue:
                          "Paiement sécurisé en espèces à la réception de votre colis.",
                      })}
                </p>
              </div>

              {(product.wilaya || shop?.wilaya) && (
                <div className="flex gap-2 items-center pt-2.5 text-xs">
                  <MapPin className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />
                  <span>
                    {t("product.details.shipped_from", { defaultValue: "Expédié depuis" })} :{" "}
                    <span className="font-semibold text-[#141414]">
                      {product.wilaya || shop?.wilaya}
                    </span>
                  </span>
                </div>
              )}

              {(product.preparationTime || shop?.avgPreparationTime) && (
                <div className="flex gap-2 items-center pt-2.5 text-xs">
                  <Clock className="w-3.5 h-3.5 text-[#141414] shrink-0" />
                  <span>
                    {t("product.details.preparation", { defaultValue: "Préparation" })} :{" "}
                    <span className="font-semibold text-[#141414] tabular-nums">
                      {product.preparationTime || shop?.avgPreparationTime || "24–48h"}
                    </span>
                  </span>
                </div>
              )}

              <div className="flex gap-2 items-start pt-2.5 text-xs text-[#63605B]">
                <RotateCcw className="w-3.5 h-3.5 text-[#141414] shrink-0 mt-0.5" />
                <span>
                  {t("product.details.return_policy", {
                    defaultValue:
                      "Retours acceptés sous 48h en cas de non-conformité ou défaut constaté.",
                  })}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
