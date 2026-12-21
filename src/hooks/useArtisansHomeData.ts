import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchApprovedArtisans, fetchArtisanTrades } from "../services/artisan.api";
import { fetchPublicArtisanOffers } from "../services/artisanOffers.api";
import { fetchArtisanSponsoredFeed } from "../services/artisanAds.api";
import { fetchWithClientCache } from "../utils/clientReadCache";
import { safeLogger } from "../utils/logger";
import { saveSearchHistory } from "../services/artisanHistory";
import { ArtisanProfile, ArtisanTrade } from "../types/artisan";
import { ArtisanOffer, ArtisanOfferPricingType } from "../types/artisanOffers";
import { ArtisanSponsoredFeedResponse } from "../types/artisanAds";
import { ArtisanFilterOptions } from "../components/artisans/filters/OlmaArtisanFilterModal";
import { OfferSortOption } from "../components/artisans/offers/OfferCatalogFilterBar";

const EMPTY_SPONSORED: ArtisanSponsoredFeedResponse = {
  lsaArtisans: [],
  contextualAds: [],
  inFeedBanners: [],
  boostedArtisanIds: {},
};

export function useArtisansHomeData() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [trades, setTrades] = useState<ArtisanTrade[]>([]);
  const tradesRef = useRef<ArtisanTrade[]>([]);
  const [offers, setOffers] = useState<ArtisanOffer[]>([]);
  const [featuredArtisans, setFeaturedArtisans] = useState<ArtisanProfile[]>([]);
  const [sponsoredFeed, setSponsoredFeed] = useState<ArtisanSponsoredFeedResponse>(EMPTY_SPONSORED);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pricingFilter, setPricingFilter] = useState<ArtisanOfferPricingType | "">("");
  const [offerSort, setOfferSort] = useState<OfferSortOption>("relevance");
  const hasLoadedOnceRef = useRef(false);
  const loadSeqRef = useRef(0);

  const [filters, setFilters] = useState<ArtisanFilterOptions>(() => ({
    q: searchParams.get("q") || undefined,
    tradeId: searchParams.get("tradeId") || searchParams.get("trade") || undefined,
    wilaya: searchParams.get("wilaya") || undefined,
    commune: searchParams.get("commune") || undefined,
    availableOnly:
      searchParams.get("available") === "true" || searchParams.get("urgency") === "true",
    minRating: searchParams.get("rating") ? Number(searchParams.get("rating")) : undefined,
    sort: "rating",
  }));

  useEffect(() => {
    fetchWithClientCache("artisans:trades:v1", fetchArtisanTrades, 10 * 60 * 1000)
      .then((data) => {
        tradesRef.current = data;
        setTrades(data);
      })
      .catch((err: unknown) => {
        safeLogger.debug("[useArtisansHomeData] Failed to load artisan trades", {
          err: err instanceof Error ? err.message : String(err),
        });
      });
  }, []);

  // Keep URL query parameters synchronized with active search filters
  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (filters.q?.trim()) nextParams.set("q", filters.q.trim());
    if (filters.tradeId) nextParams.set("tradeId", filters.tradeId);
    if (filters.wilaya) nextParams.set("wilaya", filters.wilaya);
    if (filters.commune) nextParams.set("commune", filters.commune);
    if (filters.availableOnly) nextParams.set("available", "true");
    if (filters.minRating) nextParams.set("rating", String(filters.minRating));

    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    filters.q,
    filters.tradeId,
    filters.wilaya,
    filters.commune,
    filters.availableOnly,
    filters.minRating,
    searchParams,
    setSearchParams,
  ]);

  const loadCatalogData = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    if (hasLoadedOnceRef.current) {
      setIsUpdating(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);

    try {
      const cleanQuery = filters.q?.trim() || undefined;
      const offerKey = `artisans:offers:${filters.tradeId || ""}:${filters.wilaya || ""}:${filters.commune || ""}:${cleanQuery || ""}:${pricingFilter}:${offerSort}:${filters.availableOnly ? "1" : "0"}`;
      const artisanKey = `artisans:featured:${filters.tradeId || ""}:${filters.wilaya || ""}:${filters.commune || ""}:${cleanQuery || ""}:${filters.availableOnly ? "1" : "0"}`;

      const [offersData, artisansData, adsData] = await Promise.all([
        fetchWithClientCache(
          offerKey,
          () =>
            fetchPublicArtisanOffers({
              q: cleanQuery,
              tradeId: filters.tradeId,
              wilaya: filters.wilaya,
              commune: filters.commune,
              pricingType: pricingFilter || undefined,
              availableOnly: filters.availableOnly,
              sort: offerSort,
              limit: 40,
            }),
          60 * 1000
        ),
        fetchWithClientCache(
          artisanKey,
          () =>
            fetchApprovedArtisans({
              search: cleanQuery,
              tradeId: filters.tradeId,
              wilaya: filters.wilaya,
              commune: filters.commune,
              isAvailable: filters.availableOnly ? true : undefined,
              limit: 8,
            }),
          60 * 1000
        ),
        fetchArtisanSponsoredFeed({
          tradeId: filters.tradeId,
          wilaya: filters.wilaya,
          urgencyOnly: filters.availableOnly,
        }),
      ]);

      if (loadSeqRef.current !== seq) return;

      setOffers(
        filters.minRating
          ? offersData.filter((o) => (o.artisanRating || 5) >= filters.minRating!)
          : offersData
      );
      setFeaturedArtisans(
        filters.minRating
          ? artisansData.filter((a) => (a.rating || 5) >= filters.minRating!)
          : artisansData
      );
      setSponsoredFeed(adsData);
      hasLoadedOnceRef.current = true;
    } catch {
      if (loadSeqRef.current !== seq) return;
      setLoadError("Impossible de charger le catalogue des prestations pour le moment.");
    } finally {
      if (loadSeqRef.current === seq) {
        setLoading(false);
        setIsUpdating(false);
      }
    }
  }, [filters, pricingFilter, offerSort]);

  useEffect(() => {
    loadCatalogData();
  }, [loadCatalogData]);

  // Save search history only once user pauses typing (avoids recording single-letter noise)
  useEffect(() => {
    const cleanQuery = filters.q?.trim();
    const shouldSave = Boolean(
      (cleanQuery && cleanQuery.length >= 2) || filters.tradeId || filters.wilaya
    );
    if (!shouldSave) return;

    const timer = window.setTimeout(() => {
      const tradeObj = tradesRef.current.find((t) => t.id === filters.tradeId);
      saveSearchHistory({
        term: cleanQuery && cleanQuery.length >= 2 ? cleanQuery : undefined,
        tradeId: filters.tradeId,
        tradeName: tradeObj?.name,
        wilaya: filters.wilaya,
        commune: filters.commune,
      });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [filters.q, filters.tradeId, filters.wilaya, filters.commune]);

  const handleTradeFilter = useCallback(
    (tradeKey: string) => {
      const matched = trades.find(
        (t) =>
          t.id === tradeKey ||
          t.slug === tradeKey ||
          t.name.toLowerCase().includes(tradeKey.toLowerCase())
      );
      const resolvedId = tradeKey ? matched?.id || tradeKey : undefined;
      setFilters((prev) => ({ ...prev, tradeId: resolvedId }));
    },
    [trades]
  );

  const handleRemoveFilter = useCallback((key: keyof ArtisanFilterOptions) => {
    setFilters((prev) => ({ ...prev, [key]: undefined }));
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setFilters({ sort: "rating" });
    setPricingFilter("");
    setOfferSort("relevance");
  }, []);

  return {
    trades,
    offers,
    featuredArtisans,
    sponsoredFeed,
    loading,
    isUpdating,
    loadError,
    filters,
    setFilters,
    pricingFilter,
    setPricingFilter,
    offerSort,
    setOfferSort,
    loadCatalogData,
    handleTradeFilter,
    handleRemoveFilter,
    handleResetAllFilters,
  };
}
