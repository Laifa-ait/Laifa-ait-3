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
        className="w-full flex items-center justify-between py-4 text-start font-bold text-xs uppercase tracking-wider text-[#141414] hover:text-[#9F1239] transition-colors cursor-pointer border-none bg-transparent"
      >
        <span className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-[#9F1239]" />
          <span>{t("product.details.description", { defaultValue: "Description" })}</span>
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
            <div className="pb-4 pt-1 space-y-3 text-[#63605B] text-xs sm:text-sm">
              {bilingualMode ? (
                <div className="space-y-3 text-start">
                  {(product.translations?.["ar"]?.description || product.description) && (
                    <div className="space-y-1 text-right" dir="rtl">
                      <span className="text-[10px] font-bold text-[#9F1239] bg-[#FFF1F2] px-2 py-0.5 rounded uppercase tracking-wider">
                        العربية
                      </span>
                      <p className="text-[#141414] text-xs sm:text-sm whitespace-pre-wrap leading-relaxed font-normal mt-1">
                        {product.translations?.["ar"]?.description || product.description}
                      </p>
                    </div>
                  )}
                  {(product.description || product.translations?.["fr"]?.description) && (
                    <div className="space-y-1 text-left border-t border-[#F0EDE7] pt-3" dir="ltr">
                      <span className="text-[10px] font-bold text-[#63605B] bg-[#FAF8F5] px-2 py-0.5 rounded uppercase tracking-wider">
                        Français
                      </span>
                      <p className="text-[#141414] text-xs sm:text-sm whitespace-pre-wrap leading-relaxed font-normal mt-1">
                        {product.description || product.translations?.["fr"]?.description}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[#4A4742] text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                  {product.description}
                </p>
              )}

              {isClothing && (
                <div className="flex items-center justify-between pt-2.5 border-t border-[#F0EDE7]">
                  <span className="text-[10px] font-bold text-[#8C8881] uppercase tracking-wider">
                    {t("Coupe standard / Regular Fit", {
                      defaultValue: "Coupe standard / Regular Fit",
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSizeGuide}
                    className="text-xs font-semibold text-[#9F1239] hover:underline uppercase tracking-wider flex items-center gap-1 cursor-pointer border-none bg-transparent"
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
