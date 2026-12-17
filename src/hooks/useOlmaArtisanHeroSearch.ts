import React, { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArtisanProfile, ArtisanTrade } from "../types/artisan";
import { ArtisanOffer } from "../types/artisanOffers";
import { ArtisanFilterOptions } from "../components/artisans/filters/OlmaArtisanFilterModal";
import { flattenInstantSearchItems } from "../components/artisans/hero/ArtisanInstantSearchPopup";
import {
  searchWilayasQuick,
  searchAlgerianLocationsLazy,
  type LocationSearchResult,
} from "../data/algerianCommunesLazy";
import { requestUserAlgerianWilaya } from "../utils/realEstateGeolocation";
import { useArtisanInstantSearch } from "./useArtisanInstantSearch";

const formatWhere = (w?: string, c?: string) => (c ? `${c} (${w || ""})` : w || "");

const scrollToCatalog = () => {
  const el = document.getElementById("catalogue-offres");
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

interface UseOlmaArtisanHeroSearchArgs {
  filters: ArtisanFilterOptions;
  onFilterChange: (newFilters: ArtisanFilterOptions) => void;
  onSearchSubmit: () => void;
}

export function useOlmaArtisanHeroSearch({
  filters,
  onFilterChange,
  onSearchSubmit,
}: UseOlmaArtisanHeroSearchArgs) {
  const navigate = useNavigate();
  const [isLocating, setIsLocating] = useState(false);
  const [whereTerm, setWhereTerm] = useState(() => formatWhere(filters.wilaya, filters.commune));
  const [whatTerm, setWhatTerm] = useState(filters.q || "");
  const [suggestions, setSuggestions] = useState<LocationSearchResult[]>([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [isInstantOpen, setIsInstantOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef(filters);
  const locationSeqRef = useRef(0);
  filtersRef.current = filters;

  const { result: instantResult, isSearching, activeIndex, setActiveIndex } =
    useArtisanInstantSearch({
      query: whatTerm,
      wilaya: filters.wilaya,
      commune: filters.commune,
      tradeId: filters.tradeId,
      enabled: isInstantOpen,
    });

  const flatInstantItems = useMemo(
    () => flattenInstantSearchItems(instantResult),
    [instantResult]
  );

  useEffect(() => {
    setWhatTerm(filters.q || "");
  }, [filters.q]);

  useEffect(() => {
    setWhereTerm(formatWhere(filters.wilaya, filters.commune));
  }, [filters.wilaya, filters.commune]);

  useEffect(() => {
    const trimmed = whatTerm.trim() || undefined;
    if (trimmed === filtersRef.current.q) return;
    const timer = window.setTimeout(() => {
      onFilterChange({ ...filtersRef.current, q: trimmed });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [whatTerm, onFilterChange]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsSuggestionsOpen(false);
        setIsInstantOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleWhatChange = (val: string) => {
    setWhatTerm(val);
    setIsSuggestionsOpen(false);
    setIsInstantOpen(val.trim().length >= 1);
  };

  const handleWhereChange = (val: string) => {
    setWhereTerm(val);
    setIsInstantOpen(false);
    const trimmed = val.trim();
    if (!trimmed) {
      locationSeqRef.current++;
      setSuggestions([]);
      setIsSuggestionsOpen(false);
      if (filters.wilaya || filters.commune) {
        onFilterChange({ ...filters, wilaya: undefined, commune: undefined });
      }
      return;
    }
    if (trimmed.length >= 2) {
      const seq = ++locationSeqRef.current;
      const quick = searchWilayasQuick(trimmed, 8);
      setSuggestions(quick);
      setIsSuggestionsOpen(quick.length > 0);
      void searchAlgerianLocationsLazy(trimmed, 8).then((full) => {
        if (seq !== locationSeqRef.current) return;
        setSuggestions(full);
        setIsSuggestionsOpen(full.length > 0);
      });
    } else {
      locationSeqRef.current++;
      setSuggestions([]);
      setIsSuggestionsOpen(false);
    }
  };

  const handleSelectSuggestion = (item: LocationSearchResult) => {
    setWhereTerm(item.label);
    setIsSuggestionsOpen(false);
    const wilaya =
      typeof item.wilaya === "string"
        ? item.wilaya
        : (item.wilaya as { name?: string })?.name || "";
    onFilterChange({
      ...filters,
      q: whatTerm.trim() || undefined,
      wilaya,
      commune: item.commune || undefined,
    });
    setTimeout(() => onSearchSubmit(), 50);
  };

  const handleQuickLocate = () => {
    setIsLocating(true);
    requestUserAlgerianWilaya(
      (result) => {
        setIsLocating(false);
        const label = formatWhere(result.wilaya.name, result.commune);
        setWhereTerm(label);
        onFilterChange({
          ...filters,
          wilaya: result.wilaya.name,
          commune: result.commune || undefined,
        });
        toast.success(`Position : ${label}`);
        setTimeout(() => onSearchSubmit(), 50);
      },
      (errMsg) => {
        setIsLocating(false);
        toast.error(errMsg);
      },
      () => setIsLocating(false)
    );
  };

  const handleSubmitSearch = () => {
    setIsSuggestionsOpen(false);
    setIsInstantOpen(false);
    const cleanedQuery = whatTerm.trim() || undefined;
    const trimmedWhere = whereTerm.trim();
    if (trimmedWhere.length >= 2 && !filters.wilaya) {
      const quick = searchWilayasQuick(trimmedWhere, 1);
      if (quick.length > 0) {
        handleSelectSuggestion(quick[0]);
        scrollToCatalog();
        return;
      }
      void searchAlgerianLocationsLazy(trimmedWhere, 1).then((matches) => {
        if (matches.length > 0) {
          handleSelectSuggestion(matches[0]);
        } else if (cleanedQuery !== filters.q) {
          onFilterChange({ ...filters, q: cleanedQuery });
        } else {
          onSearchSubmit();
        }
        scrollToCatalog();
      });
      return;
    }
    if (cleanedQuery !== filters.q) {
      onFilterChange({ ...filters, q: cleanedQuery });
    } else {
      onSearchSubmit();
    }
    scrollToCatalog();
  };

  const handleSelectTrade = (trade: ArtisanTrade) => {
    setIsInstantOpen(false);
    setWhatTerm("");
    onFilterChange({ ...filters, tradeId: trade.id, q: undefined });
    scrollToCatalog();
  };

  const handleSelectOffer = (offer: ArtisanOffer) => {
    setIsInstantOpen(false);
    navigate(`/artisans/offres/${offer.id}`);
  };

  const handleSelectArtisan = (artisan: ArtisanProfile) => {
    setIsInstantOpen(false);
    navigate(`/artisans/profile/${artisan.id}`);
  };

  const handleWhatKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { setIsInstantOpen(false); return; }
    if (e.key === "ArrowDown" && isInstantOpen && flatInstantItems.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatInstantItems.length);
      return;
    }
    if (e.key === "ArrowUp" && isInstantOpen && flatInstantItems.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatInstantItems.length - 1 : prev - 1));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (isInstantOpen && activeIndex >= 0 && flatInstantItems[activeIndex]) {
        const chosen = flatInstantItems[activeIndex];
        if (chosen.kind === "trade") handleSelectTrade(chosen.item);
        else if (chosen.kind === "offer") handleSelectOffer(chosen.item);
        else handleSelectArtisan(chosen.item);
        return;
      }
      handleSubmitSearch();
    }
  };

  const resetInputs = () => {
    setWhatTerm(""); setWhereTerm(""); setSuggestions([]); setIsSuggestionsOpen(false); setIsInstantOpen(false);
  };

  return {
    containerRef, whatTerm, whereTerm, isLocating, isSearching, instantResult,
    activeIndex, setActiveIndex, suggestions, isSuggestionsOpen, isInstantOpen,
    setIsInstantOpen, setSuggestions, setIsSuggestionsOpen,
    handleWhatChange, handleWhereChange, handleSelectSuggestion, handleQuickLocate,
    handleSubmitSearch, handleSelectTrade, handleSelectOffer, handleSelectArtisan,
    handleWhatKeyDown, resetInputs, setWhatTerm, setWhereTerm,
  };
}
