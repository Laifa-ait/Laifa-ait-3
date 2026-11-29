import { useEffect, useRef, useState } from "react";
import { fetchArtisanInstantSearch } from "../services/artisanOffers.api";
import { ArtisanInstantSearchResult } from "../types/artisanOffers";

interface UseArtisanInstantSearchParams {
  query: string;
  wilaya?: string;
  commune?: string;
  tradeId?: string;
  enabled: boolean;
}

export function useArtisanInstantSearch({
  query,
  wilaya,
  commune,
  tradeId,
  enabled,
}: UseArtisanInstantSearchParams) {
  const [result, setResult] = useState<ArtisanInstantSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const requestSeqRef = useRef(0);

  const trimmedQuery = query.trim();

  useEffect(() => {
    if (!enabled || trimmedQuery.length < 1) {
      setIsSearching(false);
      setActiveIndex(-1);
      if (trimmedQuery.length < 1) {
        setResult(null);
      }
      return;
    }

    const controller = new AbortController();
    const currentSeq = ++requestSeqRef.current;
    setIsSearching(true);

    const timer = window.setTimeout(async () => {
      try {
        const data = await fetchArtisanInstantSearch(
          {
            q: trimmedQuery,
            wilaya,
            commune,
            tradeId,
            limit: 5,
          },
          controller.signal
        );
        if (requestSeqRef.current !== currentSeq || controller.signal.aborted) return;
        setResult(data);
        setActiveIndex(-1);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (requestSeqRef.current !== currentSeq) return;
        setResult({
          query: trimmedQuery,
          trades: [],
          offers: [],
          artisans: [],
          totalOffers: 0,
          totalArtisans: 0,
        });
      } finally {
        if (requestSeqRef.current === currentSeq && !controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery, wilaya, commune, tradeId, enabled]);

  return {
    result,
    isSearching,
    activeIndex,
    setActiveIndex,
  };
}
