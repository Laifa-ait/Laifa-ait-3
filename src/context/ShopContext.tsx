import React, { createContext, useContext, useState, useCallback, useMemo, useRef, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Product } from "../domains/product/product.types";
import { PRODUCT_HIERARCHY } from "../constants";
import { apiGet, apiPost } from "../lib/api";
import { safeLogger } from "../utils/logger";
import { queryKeys } from "../lib/queryKeys";
import { productsApi } from "../services/api/products.api";
import { deduplicateCategoryHierarchy, deduplicateCategoryOrder } from "../utils/categoryCanonical";
import { fetchWithClientCache, invalidateClientReadCache } from "../utils/clientReadCache";

const CATEGORIES_CACHE_KEY = "settings:categories:v1";
const CATEGORIES_CLIENT_TTL_MS = 15 * 60 * 1000;

function isVerticalWithoutMarketplaceCategories(): boolean {
  if (typeof window === "undefined") return false;
  const p = window.location.pathname || "/";
  return (
    p.startsWith("/immo") ||
    p.startsWith("/olma-immo") ||
    p.startsWith("/auto") ||
    p.startsWith("/artisans") ||
    p.startsWith("/bricolage") ||
    p.startsWith("/services/bricolage") ||
    p === "/auth" ||
    p === "/forgot-password" ||
    p === "/verify-email"
  );
}

interface ShopContextType {
  fetchFeaturedProducts: (nbLimit?: number) => Promise<Product[]>;
  fetchProductsByCategory: (category: string, nbLimit?: number) => Promise<Product[]>;
  fetchProductsByIds: (ids: string[]) => Promise<Product[]>;
  fetchRecommendedProducts: (nbLimit?: number) => Promise<Product[]>;
  fetchCrossSellProducts: (product: Product, nbLimit?: number) => Promise<Product[]>;
  categoryHierarchy: Record<string, Record<string, string[]>>;
  refreshHierarchy: () => Promise<void>;
  activeCategory: string;
  setActiveCategory: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSaleFilterActive: boolean;
  setIsSaleFilterActive: (active: boolean) => void;
  activeTag: string | null;
  setActiveTag: (tag: string | null) => void;
  sortOption: string;
  setSortOption: (option: string) => void;
  activeWilaya: string;
  setActiveWilaya: (wilaya: string) => void;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export const ShopProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const hasFetchedRef = useRef(false);
  const [activeCategory, setActiveCategory] = useState("Tous");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaleFilterActive, setIsSaleFilterActive] = useState(false);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState("quality");
  const [activeWilaya, setActiveWilaya] = useState("Tous");
  const [categoryHierarchy, setCategoryHierarchy] =
    useState<Record<string, Record<string, string[]>>>(PRODUCT_HIERARCHY);

  const refreshHierarchy = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        invalidateClientReadCache(CATEGORIES_CACHE_KEY);
      }
      const data = await fetchWithClientCache<{
        hierarchy?: Record<string, Record<string, string[]>>;
        sortOrder?: string[];
        isCustomized?: boolean;
      }>(
        CATEGORIES_CACHE_KEY,
        () =>
          apiGet<{
            hierarchy?: Record<string, Record<string, string[]>>;
            sortOrder?: string[];
            isCustomized?: boolean;
          }>("/api/v1/settings/categories"),
        CATEGORIES_CLIENT_TTL_MS
      );
      if (data && data.hierarchy && Object.keys(data.hierarchy).length > 0) {
        const mergedInput: Record<string, Record<string, string[]>> = data.isCustomized
          ? { ...data.hierarchy }
          : { ...PRODUCT_HIERARCHY, ...data.hierarchy };

        const rawHierarchy = deduplicateCategoryHierarchy(mergedInput);
        const availableKeys = Object.keys(rawHierarchy);
        const sortOrder = deduplicateCategoryOrder(data.sortOrder || availableKeys, availableKeys);
        const sortedHierarchy: Record<string, Record<string, string[]>> = {};

        sortOrder.forEach((key: string) => {
          if (rawHierarchy[key]) {
            sortedHierarchy[key] = rawHierarchy[key];
          }
        });

        setCategoryHierarchy(sortedHierarchy);
      }
    } catch (err) {
      safeLogger.warn("Hierarchy refresh fallback active", { err: err instanceof Error ? err.message : String(err) });
    }
  }, []);

  React.useEffect(() => {
    if (hasFetchedRef.current || isVerticalWithoutMarketplaceCategories()) return;
    hasFetchedRef.current = true;
    const timer = setTimeout(() => {
      void refreshHierarchy(false);
    }, 650);
    return () => clearTimeout(timer);
  }, [refreshHierarchy]);

  const fetchFeaturedProducts = useCallback(async (nbLimit = 20): Promise<Product[]> => {
    try {
      return await queryClient.fetchQuery({
        queryKey: queryKeys.products.featured(nbLimit, 0),
        queryFn: () => productsApi.getFeaturedProducts(nbLimit, 0),
        staleTime: 5 * 60 * 1000,
      });
    } catch (err) {
      safeLogger.error("fetchFeaturedProducts failed", { err: err instanceof Error ? err.message : String(err) });
      return [];
    }
  }, [queryClient]);

  const fetchProductsByCategory = useCallback(async (category: string, nbLimit = 20): Promise<Product[]> => {
    try {
      return await queryClient.fetchQuery({
        queryKey: queryKeys.products.category(category || "", nbLimit),
        queryFn: () => productsApi.getProducts({ category, limit: nbLimit }),
        staleTime: 5 * 60 * 1000,
      });
    } catch (err) {
      safeLogger.error("fetchProductsByCategory failed", { err: err instanceof Error ? err.message : String(err) });
      return [];
    }
  }, [queryClient]);

  const fetchProductsByIds = useCallback(async (ids: string[]): Promise<Product[]> => {
    if (!ids || ids.length === 0) return [];
    try {
      const sortedIds = [...ids].sort();
      return await queryClient.fetchQuery({
        queryKey: queryKeys.products.list({ ids: sortedIds }),
        queryFn: async () => {
          const res = await apiPost<{ products: Product[] }>("/api/v1/products/batch", { ids });
          return res?.products || [];
        },
        staleTime: 5 * 60 * 1000,
      });
    } catch (err) {
      safeLogger.error("fetchProductsByIds failed", { err: err instanceof Error ? err.message : String(err) });
      return [];
    }
  }, [queryClient]);

  const fetchCrossSellProducts = useCallback(async (currentProduct: Product, nbLimit = 4): Promise<Product[]> => {
    let targetCategory = "Accessoires";
    const catLower = (currentProduct.category || "").toLowerCase();

    if (catLower.includes("mode") || catLower.includes("vêtement")) targetCategory = "Accessoires";
    else if (catLower.includes("téléphone") || catLower.includes("smartphone"))
      targetCategory = "Accessoires Téléphonie";
    else if (catLower.includes("pc") || catLower.includes("ordinateur")) targetCategory = "Périphériques";

    try {
      return await queryClient.fetchQuery({
        queryKey: ["products", "cross-sell", currentProduct.id, targetCategory, nbLimit],
        queryFn: async () => {
          const data = await apiGet<{ products: Product[] }>(`/api/v1/products/cross-sell?sellerId=${encodeURIComponent(currentProduct.sellerId)}&category=${encodeURIComponent(targetCategory)}&currentProductId=${encodeURIComponent(currentProduct.id)}&limit=${nbLimit}`);
          return data?.products || [];
        },
        staleTime: 5 * 60 * 1000,
      });
    } catch (err) {
      safeLogger.error("fetchCrossSellProducts failed", { err: err instanceof Error ? err.message : String(err) });
      return [];
    }
  }, [queryClient]);

  const fetchRecommendedProducts = useCallback(async (nbLimit = 8): Promise<Product[]> => {
    try {
      return await queryClient.fetchQuery({
        queryKey: ["products", "recommended", nbLimit],
        queryFn: async () => {
          const data = await apiGet<{ productIds: string[] }>("/api/v1/metadata/recommendations");
          const recommendedIds = Array.isArray(data?.productIds) ? data.productIds : [];
          if (recommendedIds.length > 0) {
            const resolved = await fetchProductsByIds(recommendedIds.slice(0, nbLimit));
            if (resolved.length > 0) return resolved;
          }
          return fetchFeaturedProducts(nbLimit);
        },
        staleTime: 5 * 60 * 1000,
      });
    } catch (err) {
      safeLogger.error("Error fetching recommended products", { err: err instanceof Error ? err.message : String(err) });
      return fetchFeaturedProducts(nbLimit);
    }
  }, [queryClient, fetchProductsByIds, fetchFeaturedProducts]);

  const value = useMemo<ShopContextType>(
    () => ({
      fetchFeaturedProducts, fetchProductsByCategory, fetchProductsByIds,
      fetchRecommendedProducts, fetchCrossSellProducts,
      activeCategory, setActiveCategory, searchQuery, setSearchQuery,
      isSaleFilterActive, setIsSaleFilterActive, activeTag, setActiveTag,
      sortOption, setSortOption, activeWilaya, setActiveWilaya,
      categoryHierarchy, refreshHierarchy,
    }),
    [
      fetchFeaturedProducts, fetchProductsByCategory, fetchProductsByIds,
      fetchRecommendedProducts, fetchCrossSellProducts,
      activeCategory, searchQuery, isSaleFilterActive, activeTag,
      sortOption, activeWilaya, categoryHierarchy, refreshHierarchy,
    ]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (context === undefined) {
    throw new Error("useShop must be used within a ShopProvider");
  }
  return context;
};
