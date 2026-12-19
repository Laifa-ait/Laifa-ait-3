import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { apiGet, apiPost } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { ShopDirectoryItem, ShopsFilterState, ShopSortOption } from "../types/shopsDirectory";
import { safeLogger } from "../utils/logger";

const INITIAL_FILTERS: ShopsFilterState = {
  searchQuery: "",
  selectedWilaya: "",
  selectedCategory: "",
  sortBy: "popular",
  onlyVerified: false,
};

export function useShopsDirectory(isArabic: boolean) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [shops, setShops] = useState<ShopDirectoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [likedShopIds, setLikedShopIds] = useState<Set<string>>(() => new Set());
  const [filters, setFilters] = useState<ShopsFilterState>(INITIAL_FILTERS);

  const fetchShops = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await apiGet<{
        success: boolean;
        shops?: ShopDirectoryItem[];
        error?: string;
      }>("/api/v1/public/shops");
      if (res && res.success && Array.isArray(res.shops)) {
        setShops(res.shops);
      } else {
        setShops([]);
        setErrorMessage(
          res?.error ||
            (isArabic ? "تعذر تحميل المتاجر." : "Impossible de charger les boutiques.")
        );
      }
    } catch (err: unknown) {
      safeLogger.error("Error fetching shops directory:", { err: err });
      setShops([]);
      setErrorMessage(
        isArabic
          ? "حدث خطأ أثناء تحميل المتاجر."
          : "Une erreur est survenue lors du chargement des boutiques."
      );
    } finally {
      setIsLoading(false);
    }
  }, [isArabic]);

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  const liveKpis = useMemo(() => {
    let totalSales = 0;
    let totalSearchesAndViews = 0;
    let ratingSum = 0;
    let ratedCount = 0;

    shops.forEach((s) => {
      totalSales += s.salesCount ?? 0;
      totalSearchesAndViews +=
        (s.searchCount ?? 0) + (s.viewsCount ?? 0) + (s.followersCount ?? 0);
      if (typeof s.rating === "number" && s.rating > 0) {
        ratingSum += s.rating;
        ratedCount += 1;
      }
    });

    return {
      totalSales,
      totalSearchesAndViews,
      averageRating: ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(1)) : null,
    };
  }, [shops]);

  const filteredShops = useMemo(() => {
    const query = filters.searchQuery.trim().toLowerCase();

    return shops
      .filter((shop) => {
        if (query) {
          const match =
            shop.shopName?.toLowerCase().includes(query) ||
            shop.description?.toLowerCase().includes(query) ||
            shop.slogan?.toLowerCase().includes(query) ||
            shop.wilaya?.toLowerCase().includes(query) ||
            shop.category?.toLowerCase().includes(query);
          if (!match) return false;
        }
        if (filters.selectedWilaya) {
          if (
            !shop.wilaya ||
            !shop.wilaya.toLowerCase().includes(filters.selectedWilaya.toLowerCase())
          ) {
            return false;
          }
        }
        if (filters.onlyVerified && !shop.isVerified) return false;
        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === "sales") {
          const diff = (b.salesCount ?? 0) - (a.salesCount ?? 0);
          return diff !== 0 ? diff : (b.popularityScore ?? 0) - (a.popularityScore ?? 0);
        }
        if (filters.sortBy === "searched") {
          const diff = (b.searchCount ?? 0) - (a.searchCount ?? 0);
          if (diff !== 0) return diff;
          const viewsDiff = (b.viewsCount ?? 0) - (a.viewsCount ?? 0);
          return viewsDiff !== 0 ? viewsDiff : (b.popularityScore ?? 0) - (a.popularityScore ?? 0);
        }
        if (filters.sortBy === "rating") return (b.rating ?? 0) - (a.rating ?? 0);
        if (filters.sortBy === "products") return (b.productsCount ?? 0) - (a.productsCount ?? 0);
        const scoreDiff = (b.popularityScore ?? 0) - (a.popularityScore ?? 0);
        return scoreDiff !== 0 ? scoreDiff : (a.rankPosition ?? 9999) - (b.rankPosition ?? 9999);
      });
  }, [shops, filters]);

  const handleOpenShop = useCallback(
    (shop: ShopDirectoryItem) => {
      const targetId = shop.sellerId || shop.id;
      const eventType = filters.searchQuery.trim() ? "directory_search_click" : "store_view";
      void apiPost(`/api/v1/public/shops/${encodeURIComponent(targetId)}/track`, {
        eventType,
        source: "shops_directory",
      }).catch(() => undefined);
      navigate(`/store/${targetId}`);
    },
    [filters.searchQuery, navigate]
  );

  const handleToggleLike = useCallback(
    (shop: ShopDirectoryItem, e: React.MouseEvent) => {
      e.stopPropagation();
      const targetId = shop.sellerId || shop.id;
      setLikedShopIds((prev) => {
        const next = new Set(prev);
        if (next.has(targetId)) next.delete(targetId);
        else next.add(targetId);
        return next;
      });
      if (currentUser) {
        void apiPost(`/api/v1/public/shops/${encodeURIComponent(targetId)}/follow`, {}).catch(
          () => undefined
        );
      }
    },
    [currentUser]
  );

  const handleSortChange = useCallback((sortBy: ShopSortOption) => {
    setFilters((prev) => ({ ...prev, sortBy }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  return {
    shops,
    filteredShops,
    liveKpis,
    isLoading,
    errorMessage,
    viewMode,
    setViewMode,
    likedShopIds,
    filters,
    setFilters,
    fetchShops,
    handleOpenShop,
    handleToggleLike,
    handleSortChange,
    handleResetFilters,
  };
}
