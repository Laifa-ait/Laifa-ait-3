import React, { useEffect, useState } from "react";
import { SideDrawer } from "../SideDrawer";
import { useUI } from "../../context/UIContext";
import { Eye, ArrowRight } from "lucide-react";
import { useShop } from "../../context/ShopContext";
import { useNavigate } from "react-router-dom";
import { Product } from "../../domains/product/product.types";
import { useTranslation } from "react-i18next";
import { safeLogger } from "../../utils/logger";

export const RecentlyViewedDrawer: React.FC = () => {
  const { t } = useTranslation();
  const { isRecentlyViewedOpen, setIsRecentlyViewedOpen } = useUI();
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const { fetchProductsByIds, fetchFeaturedProducts } = useShop();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isRecentlyViewedOpen) return;
    let cancelled = false;
    const loadRecent = async () => {
      try {
        const stored = localStorage.getItem("olma_recently_viewed");
        if (stored) {
          const ids: string[] = JSON.parse(stored);
          if (Array.isArray(ids) && ids.length > 0) {
            const recents = await fetchProductsByIds(ids);
            if (!cancelled) setRecentProducts(recents);
            return;
          }
        }
        const fallback = await fetchFeaturedProducts(4);
        if (!cancelled) setRecentProducts(fallback);
      } catch (e) {
        safeLogger.error("[Olmart]", { err: e });
      }
    };
    loadRecent();
    return () => {
      cancelled = true;
    };
  }, [isRecentlyViewedOpen, fetchProductsByIds, fetchFeaturedProducts]);

  const handleProductClick = (id: string) => {
    setIsRecentlyViewedOpen(false);
    navigate(`/product/${id}`);
  };

  return (
    <SideDrawer
      isOpen={isRecentlyViewedOpen}
      onClose={() => setIsRecentlyViewedOpen(false)}
      title={t("recently_viewed_title", "Derniers Vus")}
      icon={<Eye className="w-4 h-4" />}
    >
      <div className="p-5 sm:p-6 flex-1 overflow-y-auto bg-[#F7F6F4]">
        {recentProducts.length === 0 ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center text-[#78716C] text-center">
            <Eye className="w-10 h-10 mb-3 opacity-50" />
            <p className="text-sm font-semibold">{t("recently_viewed_empty", "Aucun produit consulté récemment.")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => handleProductClick(product.id)}
                className="group flex gap-3.5 bg-white p-3 rounded-2xl border border-[#E5E2DC] hover:border-[#CFCAC0] shadow-xs hover:shadow-sm transition-all cursor-pointer items-center"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F1EFEA] border border-[#E5E2DC] shrink-0">
                  <img
                    loading="lazy"
                    src={product.images?.[0] || product.image || undefined}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-sans font-bold uppercase text-[#9F1239] tracking-wider rtl:tracking-normal mb-0.5 truncate">
                    {product.category}
                  </p>
                  <h4 className="text-sm font-sans font-bold text-[#141414] group-hover:text-[#9F1239] truncate mb-0.5 transition-colors">
                    {product.name}
                  </h4>
                  <p className="text-xs font-extrabold text-[#57534E] tabular-nums">
                    {product.price.toLocaleString()} {t("DA", "DA")}
                  </p>
                </div>
                <div className="w-8 h-8 rounded-xl bg-[#F7F6F4] flex items-center justify-center text-[#57534E] group-hover:bg-[#141414] group-hover:text-white transition-colors shrink-0">
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SideDrawer>
  );
};
