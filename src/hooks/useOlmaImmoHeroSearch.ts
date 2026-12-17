import React, { useState, useRef, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { FilterState } from '../components/OlmaImmo/SearchFilters';
import {
  searchWilayasQuick,
  searchAlgerianLocationsLazy,
  type LocationSearchResult,
} from '../data/algerianCommunesLazy';
import { requestUserAlgerianWilaya } from '../utils/realEstateGeolocation';
import { ALGERIA_WILAYAS } from '../constants/wilayas';

interface UseOlmaImmoHeroSearchParams {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
  onSearchSubmit: () => void;
}

function formatLocationLabel(wilaya?: string, daira?: string, commune?: string): string {
  if (commune && wilaya) return `${commune} (${wilaya})`;
  if (daira && wilaya) return `${daira} (${wilaya})`;
  return wilaya || '';
}

export function useOlmaImmoHeroSearch({
  filters,
  onFilterChange,
  onSearchSubmit,
}: UseOlmaImmoHeroSearchParams) {
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [whereTerm, setWhereTerm] = useState(() =>
    formatLocationLabel(filters.wilaya, filters.daira, filters.commune)
  );
  const [suggestions, setSuggestions] = useState<LocationSearchResult[]>([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const suggestionsContainerRef = useRef<HTMLDivElement>(null);
  const searchSeqRef = useRef(0);

  useEffect(() => {
    setWhereTerm(formatLocationLabel(filters.wilaya, filters.daira, filters.commune));
  }, [filters.wilaya, filters.commune, filters.daira]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsContainerRef.current &&
        !suggestionsContainerRef.current.contains(event.target as Node)
      ) {
        setIsSuggestionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.minPrice) count++;
    if (filters.minRooms) count++;
    if (filters.minArea) count++;
    if (filters.hasActeNotarie) count++;
    if (filters.hasLivretFoncier) count++;
    if (filters.legalPaperType) count++;
    return count;
  }, [filters]);

  const scrollToListings = () => {
    const target = document.getElementById('olma-immo-listings');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const runLocationQuery = (trimmed: string) => {
    const seq = ++searchSeqRef.current;
    const quick = searchWilayasQuick(trimmed, 8);
    setSuggestions(quick);
    setIsSuggestionsOpen(quick.length > 0);
    void searchAlgerianLocationsLazy(trimmed, 8).then((full) => {
      if (seq !== searchSeqRef.current) return;
      setSuggestions(full);
      setIsSuggestionsOpen(full.length > 0);
    });
  };

  const handleWhereChange = (val: string) => {
    setWhereTerm(val);
    const trimmed = val.trim();
    const matchedWilaya = ALGERIA_WILAYAS.find(
      (w) => w.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (matchedWilaya) {
      onFilterChange({ ...filters, wilaya: matchedWilaya.name, daira: undefined, commune: undefined });
    } else if (!trimmed) {
      onFilterChange({ ...filters, wilaya: undefined, daira: undefined, commune: undefined });
    }
    if (trimmed.length >= 2) {
      runLocationQuery(trimmed);
    } else {
      searchSeqRef.current++;
      setSuggestions([]);
      setIsSuggestionsOpen(false);
    }
  };

  const handleSelectSuggestion = (item: LocationSearchResult) => {
    setWhereTerm(item.label);
    setIsSuggestionsOpen(false);

    if (item.type === 'commune') {
      onFilterChange({
        ...filters,
        wilaya: item.wilaya,
        daira: item.daira || undefined,
        commune: item.commune,
      });
    } else if (item.type === 'daira') {
      onFilterChange({ ...filters, wilaya: item.wilaya, daira: item.daira, commune: undefined });
    } else {
      onFilterChange({ ...filters, wilaya: item.wilaya, daira: undefined, commune: undefined });
    }

    setTimeout(() => onSearchSubmit(), 60);
  };

  const handleQuickLocate = () => {
    setIsLocating(true);
    requestUserAlgerianWilaya(
      (result) => {
        setIsLocating(false);
        const locationLabel = result.commune
          ? `${result.commune} (${result.wilaya.name})`
          : result.wilaya.name;
        setWhereTerm(locationLabel);
        onFilterChange({
          ...filters,
          wilaya: result.wilaya.name,
          daira: result.daira || undefined,
          commune: result.commune || undefined,
        });
        toast.success(`Position détectée : ${locationLabel}`);
        setTimeout(() => onSearchSubmit(), 60);
      },
      (errMsg) => {
        setIsLocating(false);
        toast.error(errMsg);
      },
      () => {
        setIsLocating(false);
      }
    );
  };

  const handleSearchExecution = () => {
    setIsSuggestionsOpen(false);
    const trimmed = whereTerm.trim();
    if (trimmed.length >= 2 && !filters.wilaya) {
      const quick = searchWilayasQuick(trimmed, 1);
      if (quick.length > 0) {
        handleSelectSuggestion(quick[0]);
        scrollToListings();
        return;
      }
      void searchAlgerianLocationsLazy(trimmed, 1).then((matches) => {
        if (matches.length > 0) {
          handleSelectSuggestion(matches[0]);
        } else {
          onSearchSubmit();
        }
        scrollToListings();
      });
      return;
    }
    onSearchSubmit();
    scrollToListings();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearchExecution();
    }
  };

  const handleWhereClear = () => {
    searchSeqRef.current++;
    setWhereTerm('');
    setSuggestions([]);
    setIsSuggestionsOpen(false);
    onFilterChange({ ...filters, wilaya: undefined, daira: undefined, commune: undefined });
  };

  const handleWhereFocus = (results?: LocationSearchResult[]) => {
    if (results) {
      setSuggestions(results);
      setIsSuggestionsOpen(results.length > 0);
      return;
    }
    if (whereTerm.trim().length >= 2) {
      runLocationQuery(whereTerm.trim());
    }
  };

  return {
    isFilterModalOpen,
    setIsFilterModalOpen,
    isLocating,
    whereTerm,
    setWhereTerm,
    suggestions,
    isSuggestionsOpen,
    suggestionsContainerRef,
    activeFilterCount,
    scrollToListings,
    handleWhereChange,
    handleWhereClear,
    handleWhereFocus,
    handleSelectSuggestion,
    handleQuickLocate,
    handleSearchExecution,
    handleKeyDown,
  };
}
