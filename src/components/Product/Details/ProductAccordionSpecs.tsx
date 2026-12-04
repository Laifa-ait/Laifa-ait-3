import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { Layers, ChevronDown } from "lucide-react";
import { Product } from "../../../domains/product/product.types";

export interface ProductAccordionSpecsProps {
  product: Product;
  isOpen: boolean;
  onToggle: () => void;
  isClothing: boolean;
  getTranslatedMaterials: () => string | null;
  getTranslatedSeason: () => string | null;
  detailedAttributes: Array<{ label: string; value: string; unit?: string }>;
}

export const ProductAccordionSpecs: React.FC<ProductAccordionSpecsProps> = ({
  product,
  isOpen,
  onToggle,
  isClothing,
  getTranslatedMaterials,
  getTranslatedSeason,
  detailedAttributes,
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
          <Layers className="w-4 h-4 text-[#9F1239]" />
          <span>
            {t("product.details.specifications", { defaultValue: "Caractéristiques" })}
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
            <div className="pb-4 pt-1 text-xs divide-y divide-[#F0EDE7]">
              {(product.category || product.subcategory) && (
                <div className="flex justify-between items-start py-2 gap-3">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider shrink-0">
                    {t("Catégorie", { defaultValue: "Catégorie" })}
                  </span>
                  <span className="text-[#141414] font-semibold text-end text-xs">
                    {[
                      product.category,
                      product.subcategory,
                      product.subSubCategory || product.subCategory,
                    ]
                      .filter(Boolean)
                      .join(" › ")}
                  </span>
                </div>
              )}

              {product.energyClass && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Classe énergétique", { defaultValue: "Classe énergétique" })}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-white bg-[#141414] font-extrabold text-[11px] px-2 py-0.5 rounded">
                      {product.energyClass}
                    </span>
                    <span className="text-[11px] text-[#8C8881] font-medium">
                      Échelle A à G
                    </span>
                  </div>
                </div>
              )}

              {product.sku && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Référence / SKU", { defaultValue: "Référence" })}
                  </span>
                  <span className="font-mono text-xs text-[#141414] font-bold select-all tabular-nums">
                    {product.sku}
                  </span>
                </div>
              )}

              {product.brand && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Marque", { defaultValue: "Marque" })}
                  </span>
                  <span className="text-[#141414] font-bold">{product.brand}</span>
                </div>
              )}

              {product.condition && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("État", { defaultValue: "État" })}
                  </span>
                  <span className="text-[#141414] font-bold">{product.condition}</span>
                </div>
              )}

              {product.gender && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Public cible / Genre", { defaultValue: "Public cible" })}
                  </span>
                  <span className="text-[#141414] font-bold">{product.gender}</span>
                </div>
              )}

              {product.warranty && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Garantie", { defaultValue: "Garantie" })}
                  </span>
                  <span className="text-[#9F1239] font-bold">{product.warranty}</span>
                </div>
              )}

              {product.materials && product.materials.length > 0 && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Matière", { defaultValue: "Matière" })}
                  </span>
                  <span className="text-[#141414] font-bold text-end">
                    {getTranslatedMaterials()}
                    {product.otherMaterial ? ` (${product.otherMaterial})` : ""}
                  </span>
                </div>
              )}

              {(product.weight || product.dimensions) && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Dimensions & Poids", { defaultValue: "Dimensions & Poids" })}
                  </span>
                  <span className="text-[#141414] font-bold tabular-nums text-end">
                    {product.weight ? `${product.weight} kg` : ""}
                    {product.weight && product.dimensions ? " · " : ""}
                    {product.dimensions ? `${product.dimensions}` : ""}
                  </span>
                </div>
              )}

              {product.season && (
                <div className="flex justify-between items-center py-2">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {t("Saison", { defaultValue: "Saison" })}
                  </span>
                  <span className="text-[#141414] font-bold">{getTranslatedSeason()}</span>
                </div>
              )}

              {detailedAttributes.map((attr, idx) => (
                <div key={idx} className="flex justify-between items-center py-2 gap-3">
                  <span className="text-[#8C8881] font-semibold text-[11px] uppercase tracking-wider">
                    {attr.label}
                  </span>
                  <span className="text-[#141414] font-bold tabular-nums text-end">
                    {attr.value}
                    {attr.unit ? ` ${attr.unit}` : ""}
                  </span>
                </div>
              ))}

              {isClothing && (
                <div className="pt-2.5 text-[11px] text-[#63605B] italic">
                  {t(
                    "Conseil d'entretien : Laver sur l'envers à 30°C avec des coloris similaires.",
                    {
                      defaultValue:
                        "Conseil d'entretien : Laver sur l'envers à 30°C avec des coloris similaires.",
                    }
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
