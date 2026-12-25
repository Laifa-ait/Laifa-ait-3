import React, { useState, useEffect, useMemo } from "react";
import { Product } from "../../domains/product/product.types";
import { ProductCard } from "../Product/ProductCard";
import { useTranslation } from "react-i18next";
import { fetchWithClientCache, getCachedClientData } from "../../utils/clientReadCache";

const ENDLESS_PAGE1_CACHE_KEY = "home:endless:page1:v2";
const ENDLESS_CACHE_TTL_MS = 5 * 60 * 1000;
const INITIAL_FETCH_LIMIT = 20;
const LOAD_MORE_LIMIT = 10;

interface HomeEndlessGridProps {
  excludeProductIds?: string[];
}

export const HomeEndlessGrid: React.FC<HomeEndlessGridProps> = ({
  excludeProductIds = [],
}) => {
  const { t } = useTranslation();
  const cachedPage1 = getCachedClientData<Product[]>(ENDLESS_PAGE1_CACHE_KEY);
  const [products, setProducts] = useState<Product[]>(cachedPage1 || []);
  const [loading, setLoading] = useState(!cachedPage1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState((cachedPage1?.length || 0) >= INITIAL_FETCH_LIMIT);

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
                return homeData.featuredProducts.slice(0, INITIAL_FETCH_LIMIT);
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
    const filtered = products.filter((p) => !excluded.has(p.id));
    // Fallback to initial products when deduplication empties the grid completely
    return filtered.length > 0 ? filtered : products.slice(0, INITIAL_FETCH_LIMIT);
  }, [products, excludeProductIds]);

  if (loading) {
    return (
      <section className="w-full max-w-[90rem] mx-auto px-3 sm:px-6 md:px-8 mb-8 sm:mb-12">
        <div className="h-5 w-44 bg-[#E8ECF2] animate-pulse rounded-lg mb-3" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
          {[...Array(10)].map((_, i) => (
            <div
              key={i}
              className="aspect-[4/5] rounded-xl sm:rounded-2xl bg-[#E8ECF2] animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (visibleProducts.length === 0) return null;

  return (
    <section className="w-full max-w-[90rem] mx-auto px-3 sm:px-6 md:px-8 mb-8 sm:mb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 mb-3 sm:mb-4 pb-2.5 border-b border-[#E5E9F0]">
        <div className="space-y-0.5">
          <h2 className="font-sans text-[15px] sm:text-xl font-bold tracking-tight text-[#1F2937] text-balance">
            {t("home.endless_grid.title")}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            {t("home.endless_grid.subtitle")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
        {visibleProducts.map((product, i) => (
          <ProductCard key={product.id} product={product} index={i} />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center mt-5 sm:mt-7">
          <button
            type="button"
            onClick={loadMoreProducts}
            disabled={loadingMore}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-white hover:bg-[#FFF1F3] active:bg-[#FFE4E8] border border-[#D1D8E3] hover:border-[#D91E49] text-[#1F2937] hover:text-[#D91E49] text-xs font-semibold transition-colors duration-200 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {loadingMore ? (
              <span className="flex items-center gap-1.5" aria-label={t("loading", "Chargement...")}>
                <span className="w-1.5 h-1.5 bg-[#D91E49] rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-[#D91E49] rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-[#D91E49] rounded-full animate-bounce" />
              </span>
            ) : (
              <span>{t("home.endless_grid.load_more")}</span>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
