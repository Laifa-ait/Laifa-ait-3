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
        className="w-full flex items-center justify-between py-2.5 sm:py-3 text-start font-bold text-[11px] sm:text-xs text-[#1F2937] hover:text-[#D91E49] transition-colors cursor-pointer border-none bg-transparent"
      >
        <span className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[#D91E49]" />
          <span>
            {t("product.details.specifications", { defaultValue: "Caractéristiques" })}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#1F2937]" : ""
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
            <div className="pb-3 pt-0.5 text-[11px] sm:text-xs divide-y divide-[#F0F2F6]">
              {(product.category || product.subcategory) && (
                <div className="flex justify-between items-start py-1.5 gap-3">
                  <span className="text-[#64748B] font-medium shrink-0">
                    {t("Catégorie", { defaultValue: "Catégorie" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold text-end">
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
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Classe énergétique", { defaultValue: "Classe énergétique" })}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-white bg-[#1F2937] font-mono font-bold text-[10px] px-1.5 py-0.5 rounded-md">
                      {product.energyClass}
                    </span>
                    <span className="text-[10px] text-[#64748B]">Échelle A à G</span>
                  </div>
                </div>
              )}

              {product.sku && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Référence / SKU", { defaultValue: "Référence" })}
                  </span>
                  <span className="font-mono text-[#1F2937] font-semibold select-all tabular-nums">
                    {product.sku}
                  </span>
                </div>
              )}

              {product.brand && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Marque", { defaultValue: "Marque" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold">{product.brand}</span>
                </div>
              )}

              {product.condition && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("État", { defaultValue: "État" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold">{product.condition}</span>
                </div>
              )}

              {product.gender && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Public cible / Genre", { defaultValue: "Public cible" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold">{product.gender}</span>
                </div>
              )}

              {product.warranty && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Garantie", { defaultValue: "Garantie" })}
                  </span>
                  <span className="text-[#D91E49] font-semibold">{product.warranty}</span>
                </div>
              )}

              {product.materials && product.materials.length > 0 && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Matière", { defaultValue: "Matière" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold text-end">
                    {getTranslatedMaterials()}
                    {product.otherMaterial ? ` (${product.otherMaterial})` : ""}
                  </span>
                </div>
              )}

              {(product.weight || product.dimensions) && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Dimensions & Poids", { defaultValue: "Dimensions & Poids" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold font-mono tabular-nums text-end">
                    {product.weight ? `${product.weight} kg` : ""}
                    {product.weight && product.dimensions ? " · " : ""}
                    {product.dimensions ? `${product.dimensions}` : ""}
                  </span>
                </div>
              )}

              {product.season && (
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#64748B] font-medium">
                    {t("Saison", { defaultValue: "Saison" })}
                  </span>
                  <span className="text-[#1F2937] font-semibold">{getTranslatedSeason()}</span>
                </div>
              )}

              {detailedAttributes.map((attr, idx) => (
                <div key={idx} className="flex justify-between items-center py-1.5 gap-3">
                  <span className="text-[#64748B] font-medium">{attr.label}</span>
                  <span className="text-[#1F2937] font-semibold tabular-nums text-end">
                    {attr.value}
                    {attr.unit ? ` ${attr.unit}` : ""}
                  </span>
                </div>
              ))}

              {isClothing && (
                <div className="pt-2 text-[11px] text-[#64748B] italic">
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
