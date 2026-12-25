import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { FileText, ChevronDown } from "lucide-react";
import { Product } from "../../../domains/product/product.types";

export interface ProductAccordionDescriptionProps {
  product: Product;
  bilingualMode: boolean;
  isOpen: boolean;
  onToggle: () => void;
  isClothing: boolean;
  onOpenSizeGuide: () => void;
}

export const ProductAccordionDescription: React.FC<ProductAccordionDescriptionProps> = ({
  product,
  bilingualMode,
  isOpen,
  onToggle,
  isClothing,
  onOpenSizeGuide,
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
          <FileText className="w-3.5 h-3.5 text-[#D91E49]" />
          <span>{t("product.details.description", { defaultValue: "Description" })}</span>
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
            <div className="pb-3 pt-0.5 space-y-2.5 text-[#475569] text-xs">
              {bilingualMode ? (
                <div className="space-y-2.5 text-start">
                  {(product.translations?.["ar"]?.description || product.description) && (
                    <div className="space-y-1 text-end" dir="rtl">
                      <span className="text-[10px] font-bold text-[#D91E49] bg-[#FFF1F3] px-1.5 py-0.5 rounded-md border border-[#FECDD3]">
                        العربية
                      </span>
                      <p className="text-[#1F2937] text-xs whitespace-pre-wrap leading-relaxed font-normal mt-1">
                        {product.translations?.["ar"]?.description || product.description}
                      </p>
                    </div>
                  )}
                  {(product.description || product.translations?.["fr"]?.description) && (
                    <div className="space-y-1 text-start border-t border-[#E5E9F0] pt-2.5" dir="ltr">
                      <span className="text-[10px] font-bold text-[#475569] bg-[#F0F2F6] px-1.5 py-0.5 rounded-md">
                        Français
                      </span>
                      <p className="text-[#1F2937] text-xs whitespace-pre-wrap leading-relaxed font-normal mt-1">
                        {product.description || product.translations?.["fr"]?.description}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[#475569] text-xs whitespace-pre-wrap leading-relaxed">
                  {product.description}
                </p>
              )}

              {isClothing && (
                <div className="flex items-center justify-between pt-2 border-t border-[#E5E9F0]">
                  <span className="text-[10px] font-semibold text-[#64748B]">
                    {t("Coupe standard / Regular Fit", {
                      defaultValue: "Coupe standard / Regular Fit",
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSizeGuide}
                    className="text-[11px] font-semibold text-[#D91E49] hover:underline flex items-center gap-1 cursor-pointer border-none bg-transparent"
                  >
                    {t("product.details.size_guide", { defaultValue: "Guide des tailles" })}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
