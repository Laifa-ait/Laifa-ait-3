import React, { useState, useEffect, useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Product } from "../../domains/product/product.types";
import { ProductCard } from "../Product/ProductCard";
import { useTranslation } from "react-i18next";
import { fetchWithClientCache, getCachedClientData } from "../../utils/clientReadCache";

const ENDLESS_PAGE1_CACHE_KEY = "home:endless:page1:v1";
const ENDLESS_CACHE_TTL_MS = 5 * 60 * 1000;

interface HomeEndlessGridProps {
  excludeProductIds?: string[];
}

export const HomeEndlessGrid: React.FC<HomeEndlessGridProps> = ({
  excludeProductIds = [],
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cachedPage1 = getCachedClientData<Product[]>(ENDLESS_PAGE1_CACHE_KEY);
  const [products, setProducts] = useState<Product[]>(cachedPage1 || []);
  const [loading, setLoading] = useState(!cachedPage1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState((cachedPage1?.length || 0) >= 24);

  const INITIAL_FETCH_LIMIT = 24;
  const LOAD_MORE_LIMIT = 12;

  useEffect(() => {
    let cancelled = false;
    const fetchInitial = async () => {
      try {
        const docs = await fetchWithClientCache<Product[]>(
          ENDLESS_PAGE1_CACHE_KEY,
          async () => {
            try {
              const res = await fetch(
                `/api/v1/public/home-endless-grid?limit=${INITIAL_FETCH_LIMIT}`
              );
              if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.products) && data.products.length > 0) {
                  return data.products as Product[];
                }
              }
            } catch {
              // Proceed to cached home-data fallback
            }

            try {
              const homeData = getCachedClientData<{ featuredProducts?: Product[] }>(
                "home:data:v1"
              );
              if (homeData?.featuredProducts && homeData.featuredProducts.length > 0) {
                return homeData.featuredProducts;
              }
            } catch {
              // Ignore
            }

            return [];
          },
          ENDLESS_CACHE_TTL_MS,
          (items) => Array.isArray(items) && items.length > 0
        );

        if (!cancelled) {
          const validDocs = docs.filter((d) => d && (d.stock === undefined || d.stock > 0));
          setProducts(validDocs);
          setHasMore(docs.length >= INITIAL_FETCH_LIMIT);
        }
      } catch {
        // Silently handle error and set empty state
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadMoreProducts = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      let newDocs: Product[] = [];
      try {
        const res = await fetch(
          `/api/v1/public/home-endless-grid?limit=${LOAD_MORE_LIMIT}&offset=${products.length}`
        );
        if (res.ok) {
          const data = await res.json();
          newDocs = data.products || [];
        }
      } catch {
        // Fetch failed
      }

      const validNewDocs = newDocs.filter((d) => d && (d.stock === undefined || d.stock > 0));

      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const filteredNew = validNewDocs.filter((p) => !existingIds.has(p.id));
        return [...prev, ...filteredNew];
      });

      setHasMore(newDocs.length >= LOAD_MORE_LIMIT);
    } catch {
      // Handle load more error silently
    } finally {
      setLoadingMore(false);
    }
  };

  const visibleProducts = useMemo(() => {
    if (excludeProductIds.length === 0) return products;
    const excluded = new Set(excludeProductIds);
    return products.filter((p) => !excluded.has(p.id));
  }, [products, excludeProductIds]);

  if (loading) {
    return (
      <section className="w-full max-w-[90rem] mx-auto px-3.5 sm:px-6 md:px-8 mb-14 sm:mb-20">
        <div className="h-7 w-52 bg-[#F1EFEA] animate-pulse rounded-lg mb-5" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="aspect-[4/5] rounded-xl sm:rounded-2xl bg-[#F1EFEA] animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  // All catalog items are already displayed in the dynamic section above: avoid duplicate row
  if (visibleProducts.length === 0 && !hasMore) {
    return (
      <section className="w-full max-w-[90rem] mx-auto px-3.5 sm:px-6 md:px-8 mb-14 sm:mb-18 pt-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-2xl bg-white border border-[#E5E2DC]">
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#141414]">
              {t("home.endless_grid.explore_all_title", "Parcourir tout le catalogue Olmart")}
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              {t(
                "home.endless_grid.explore_all_desc",
                "Filtrez par wilaya, catégorie, prix et boutiques vérifiées."
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/shop")}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#141414] hover:bg-[#9F1239] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer border-none whitespace-nowrap shrink-0"
          >
            <span>{t("home.endless_grid.open_catalog", "Ouvrir le catalogue")}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full max-w-[90rem] mx-auto px-3.5 sm:px-6 md:px-8 mb-14 sm:mb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 mb-4 sm:mb-5 pb-3 border-b border-[#E5E2DC]">
        <div className="space-y-0.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#141414] text-balance">
            {t("home.endless_grid.title")}
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] font-medium">
            {t("home.endless_grid.subtitle")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
        {visibleProducts.map((product, i) => (
          <ProductCard key={product.id} product={product} index={i} />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center mt-10 sm:mt-12">
          <button
            type="button"
            onClick={loadMoreProducts}
            disabled={loadingMore}
            className="group relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#141414] hover:bg-[#9F1239] active:bg-[#881337] text-white text-xs sm:text-sm font-bold tracking-wide rounded-xl transition-colors duration-200 shadow-sm hover:shadow-md disabled:opacity-60 cursor-pointer border-none whitespace-nowrap"
          >
            {loadingMore ? (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-[#FDA4AF] rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-2 h-2 bg-[#FDA4AF] rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-2 h-2 bg-[#FDA4AF] rounded-full animate-bounce" />
              </div>
            ) : (
              <span>{t("home.endless_grid.load_more")}</span>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
