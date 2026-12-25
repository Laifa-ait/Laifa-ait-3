import React from "react";
import { Product } from "../../../domains/product/product.types";
import { Shop } from "../../../domains/seller/shop.types";
import { ProductAccordionDescription } from "./ProductAccordionDescription";
import { ProductAccordionSpecs } from "./ProductAccordionSpecs";
import { ProductAccordionShipping } from "./ProductAccordionShipping";
import { Ruler, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface ProductAccordionsBentoProps {
  product: Product;
  shop: Shop | null;
  currentLang: string;
  bilingualMode: boolean;
  openAccordion: string | null;
  onToggleAccordion: (section: string) => void;
  onOpenSizeGuide: () => void;
  isClothing: boolean;
  getTranslatedMaterials: () => string | null;
  getTranslatedSeason: () => string | null;
  detailedAttributes: Array<{ label: string; value: string; unit?: string }>;
}

export const ProductAccordionsBento: React.FC<ProductAccordionsBentoProps> = ({
  product,
  shop,
  bilingualMode,
  openAccordion,
  onToggleAccordion,
  onOpenSizeGuide,
  isClothing,
  getTranslatedMaterials,
  getTranslatedSeason,
  detailedAttributes,
}) => {
  const { t } = useTranslation();
  const showSizeGuide = isClothing || Boolean(product.sizes && product.sizes.length > 0);

  return (
    <div className="divide-y divide-[#E5E9F0] border-t border-[#E5E9F0]">
      <ProductAccordionDescription
        product={product}
        bilingualMode={bilingualMode}
        isOpen={openAccordion === "description"}
        onToggle={() => onToggleAccordion("description")}
        isClothing={isClothing}
        onOpenSizeGuide={onOpenSizeGuide}
      />

      <ProductAccordionSpecs
        product={product}
        isOpen={openAccordion === "composition"}
        onToggle={() => onToggleAccordion("composition")}
        isClothing={isClothing}
        getTranslatedMaterials={getTranslatedMaterials}
        getTranslatedSeason={getTranslatedSeason}
        detailedAttributes={detailedAttributes}
      />

      <ProductAccordionShipping
        product={product}
        shop={shop}
        isOpen={openAccordion === "shipping"}
        onToggle={() => onToggleAccordion("shipping")}
      />

      {showSizeGuide && (
        <button
          type="button"
          onClick={onOpenSizeGuide}
          className="w-full flex items-center justify-between py-2.5 sm:py-3 text-start font-bold text-[11px] sm:text-xs text-[#1F2937] hover:text-[#D91E49] transition-colors cursor-pointer border-none bg-transparent"
        >
          <span className="flex items-center gap-2">
            <Ruler className="w-3.5 h-3.5 text-[#D91E49]" />
            <span>
              {t("product.details.size_guide", { defaultValue: "Guide des tailles" })}
            </span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[#64748B] rtl:rotate-180" />
        </button>
      )}
    </div>
  );
};
