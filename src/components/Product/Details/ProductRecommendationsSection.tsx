import React from "react";
import { useTranslation } from "react-i18next";
import { Product } from "../../../domains/product/product.types";
import { MiniProductCard } from "./MiniProductCard";

interface ProductRecommendationsSectionProps {
  products: Product[];
  loading: boolean;
  currentLang?: string;
}

export const ProductRecommendationsSection: React.FC<ProductRecommendationsSectionProps> = ({
  products,
  loading,
  currentLang = "fr",
}) => {
  const { t } = useTranslation();

  return (
    <section className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-[#E7E3DC]">
      <div className="mb-5 sm:mb-6">
        <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#141414]">
          {t("product.you_might_also_like", { defaultValue: "Vous aimerez aussi" })}
        </h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl overflow-hidden border border-[#E7E3DC] p-2.5 animate-pulse space-y-2.5"
            >
              <div className="aspect-square bg-[#F4F1EC] rounded-xl" />
              <div className="h-3 bg-[#ECE8E0] rounded w-1/2" />
              <div className="h-3.5 bg-[#ECE8E0] rounded w-3/4" />
              <div className="h-3 bg-[#ECE8E0] rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-5">
          {products.map((p) => (
            <div key={p.id} className="w-full">
              <MiniProductCard product={p} currentLang={currentLang} />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[#63605B] text-sm py-2">
          {t("product.no_recommendations", {
            defaultValue: "Aucune recommandation pour le moment.",
          })}
        </p>
      )}
    </section>
  );
};
