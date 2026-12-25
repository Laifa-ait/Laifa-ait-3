import React, { Suspense, useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Search, X, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useShop } from "../../context/ShopContext";
import { useDebounce } from "../../hooks/useDebounce";
import { useSearchOverlayState } from "./useSearchOverlayState";
import { lazyWithRetry } from "../../utils/lazyWithRetry";
import type { SearchDropdownContentProps } from "./SearchDropdownContent";

const SearchDropdownContent = lazyWithRetry<SearchDropdownContentProps>(
  () => import("./SearchDropdownContent"),
  "SearchDropdownContent",
  { fallbackToNull: true }
);

const ROTATING_HINTS = [
  { key: "search.hint_1", fallback: "Robe de soirée luxe & Caftan" },
  { key: "search.hint_2", fallback: "Sneakers en cuir DZ & Chaussures" },
  { key: "search.hint_3", fallback: "Smartphones & Accessoires Tech" },
  { key: "search.hint_4", fallback: "Électroménager & Maison" },
  { key: "search.hint_5", fallback: "Pack mariée traditionnel" },
  { key: "search.hint_6", fallback: "Outillage & Bricolage pro" },
];

interface AdvancedSearchbarProps {
  className?: string;
  isMobile?: boolean;
  variant?: "default" | "glass" | "discreet" | "transparent";
}

export const AdvancedSearchbar: React.FC<AdvancedSearchbarProps> = ({
  className = "",
  variant: _variant = "default",
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setSearchQuery, searchQuery: globalSearchQuery } = useShop();

  const [localQuery, setLocalQuery] = useState("");
  const debouncedQuery = useDebounce(localQuery, 160);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isOverlayActive = isFocused || showDropdown;

  const {
    results,
    setResults,
    matchedStores,
    suggestions,
    isSearching,
    recentSearches,
    fallbackProducts,
    saveSearchTerm,
    clearRecentSearches,
  } = useSearchOverlayState(debouncedQuery, isOverlayActive);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/") {
        const activeEl = document.activeElement;
        const isInput =
          activeEl &&
          (activeEl.tagName === "INPUT" ||
            activeEl.tagName === "TEXTAREA" ||
            (activeEl as HTMLElement).isContentEditable);
        if (!isInput && inputRef.current) {
          e.preventDefault();
          inputRef.current.focus();
          setIsFocused(true);
          setShowDropdown(true);
        }
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (localQuery) return;
    const interval = setInterval(() => {
      setHintIndex((prev) => (prev + 1) % ROTATING_HINTS.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [localQuery]);

  useEffect(() => {
    if (!globalSearchQuery) setLocalQuery("");
  }, [globalSearchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
        setShowDropdown(false);
        inputRef.current?.blur();
      }
    };
    if (isOverlayActive) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOverlayActive]);

  const handleSearchSubmit = () => {
    const safeQuery = String(localQuery || "").trim();
    if (safeQuery) {
      saveSearchTerm(safeQuery);
      setSearchQuery(safeQuery);
      setShowDropdown(false);
      setIsFocused(false);
      navigate("/shop");
    }
  };

  return (
    <>
      {isOverlayActive &&
        createPortal(
          <div
            onClick={() => {
              setIsFocused(false);
              setShowDropdown(false);
              inputRef.current?.blur();
            }}
            className="fixed inset-0 bg-[#1F2937]/30 backdrop-blur-xs z-[90] transition-opacity duration-200"
          />,
          document.body
        )}

      <div
        ref={containerRef}
        className={`relative w-full ${isOverlayActive ? "z-[105]" : "z-[10]"} ${className}`}
      >
        <div
          className={`flex items-center w-full rounded-xl transition-all duration-200 h-9 sm:h-10 p-1 ${
            isOverlayActive
              ? "bg-white border-2 border-[#D91E49] shadow-[0_8px_20px_rgba(31,41,55,0.08)] ring-2 ring-[#D91E49]/12"
              : "bg-[#F0F2F6] hover:bg-white border border-[#E5E9F0] hover:border-[#D1D8E3]"
          }`}
        >
          <div className="hidden sm:flex items-center justify-center shrink-0 text-[#64748B] ps-2.5 pe-1.5">
            <Search className="w-4 h-4 stroke-[2]" />
          </div>

          <div className="relative flex-1 h-full flex items-center overflow-hidden">
            <input
              ref={inputRef}
              type="text"
              value={localQuery}
              aria-label={t("nav.search_aria", "Rechercher sur Olmart")}
              onChange={(e) => {
                setLocalQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => {
                setIsFocused(true);
                setShowDropdown(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearchSubmit();
                } else if (e.key === "Escape") {
                  setShowDropdown(false);
                  setIsFocused(false);
                  inputRef.current?.blur();
                }
              }}
              placeholder={
                localQuery
                  ? ""
                  : t(ROTATING_HINTS[hintIndex].key, ROTATING_HINTS[hintIndex].fallback)
              }
              autoComplete="off"
              spellCheck="false"
              className="bg-transparent border-none focus:outline-none w-full h-full px-2 sm:px-1 font-medium text-[#1F2937] placeholder:text-[#475569] text-xs sm:text-sm"
            />
          </div>

          {isSearching ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin mx-1.5 text-[#D91E49] shrink-0" />
          ) : localQuery ? (
            <button
              type="button"
              onClick={() => {
                setLocalQuery("");
                setResults([]);
              }}
              aria-label={t("search.clear", "Effacer")}
              className="p-1 rounded-lg hover:bg-[#E8ECF2] text-[#64748B] hover:text-[#1F2937] mx-0.5 cursor-pointer border-none bg-transparent"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleSearchSubmit}
            aria-label={t("nav.search_btn", "Rechercher")}
            className="h-full px-2.5 sm:px-4 bg-[#D91E49] hover:bg-[#B8163B] active:bg-[#9B1232] text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 active:scale-95 transition-colors duration-200 shrink-0 cursor-pointer border-none whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 sm:hidden stroke-[2.2]" />
            <span className="hidden sm:inline">{t("nav.search_btn", "Rechercher")}</span>
          </button>
        </div>

        {isOverlayActive && (
          <div className="absolute left-0 right-0 top-full mt-1.5 w-full md:left-1/2 md:-translate-x-1/2 md:w-[760px] lg:w-[860px] bg-white border border-[#E5E9F0] shadow-[0_12px_28px_rgba(31,41,55,0.1)] z-[150] rounded-xl md:rounded-2xl overflow-hidden max-h-[75vh] md:max-h-[80vh] overflow-y-auto">
            <div className="p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E9F0]">
                <span className="text-xs font-semibold text-[#D91E49]">
                  {String(localQuery || "").trim()
                    ? t("search_direct_results", "Résultats directs")
                    : t("explore_catalog", "Articles recommandés")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsFocused(false);
                    setShowDropdown(false);
                  }}
                  className="p-1 rounded-lg hover:bg-[#F0F2F6] text-[#64748B] hover:text-[#1F2937] cursor-pointer border-none bg-transparent shrink-0"
                  aria-label={t("search.close", "Fermer")}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <Suspense fallback={null}>
                <SearchDropdownContent
                  query={localQuery}
                  localQuery={localQuery}
                  loading={isSearching}
                  isSearching={isSearching}
                  filteredStores={matchedStores}
                  suggestions={suggestions}
                  results={results}
                  filteredResults={results}
                  recentSearches={recentSearches}
                  trendingProducts={fallbackProducts}
                  fallbackProducts={fallbackProducts}
                  onSelectTerm={(term) => {
                    setLocalQuery(term);
                    setSearchQuery(term);
                    setShowDropdown(false);
                    setIsFocused(false);
                    navigate("/shop");
                  }}
                  onClearRecent={clearRecentSearches}
                  onSelectStore={(storeId) => {
                    navigate(`/store/${storeId}`);
                    setShowDropdown(false);
                    setIsFocused(false);
                  }}
                  onSelectProduct={(productId, name) => {
                    saveSearchTerm(name);
                    setShowDropdown(false);
                    setIsFocused(false);
                    navigate(`/product/${productId}`);
                  }}
                  onSubmitSearch={handleSearchSubmit}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
