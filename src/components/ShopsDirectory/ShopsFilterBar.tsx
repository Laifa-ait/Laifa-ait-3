import React from "react";
import {
  Search,
  X,
  MapPin,
  CheckCircle2,
  LayoutGrid,
  List,
} from "lucide-react";
import { ALGERIA_WILAYAS } from "../../constants";
import { ShopsFilterState } from "../../types/shopsDirectory";

interface ShopsFilterBarProps {
  filters: ShopsFilterState;
  setFilters: React.Dispatch<React.SetStateAction<ShopsFilterState>>;
  viewMode: "grid" | "list";
  setViewMode: (mode: "grid" | "list") => void;
  isArabic: boolean;
}

export const ShopsFilterBar: React.FC<ShopsFilterBarProps> = ({
  filters,
  setFilters,
  viewMode,
  setViewMode,
  isArabic,
}) => {
  return (
    <section>
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="flex-1 min-w-[220px] flex items-center h-11 rounded-full bg-white border border-[#EAE8F5] shadow-[0_2px_10px_rgba(24,21,44,0.03)] focus-within:border-[#7B4BFF]/50 focus-within:ring-2 focus-within:ring-[#7B4BFF]/15 px-4 transition-all">
          <Search className="w-4 h-4 text-[#7D7896] shrink-0" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
            }
            placeholder={
              isArabic ? "ابحث عن متجر..." : "Rechercher une boutique..."
            }
            className="w-full bg-transparent px-2.5 text-[13.5px] text-[#18152C] placeholder-[#8E89A6] outline-none"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, searchQuery: "" }))}
              aria-label="Effacer la recherche"
              className="p-0.5 text-[#8E89A6] hover:text-[#18152C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="h-11 rounded-full bg-white border border-[#EAE8F5] shadow-[0_2px_10px_rgba(24,21,44,0.03)] px-3.5 inline-flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-[#6C3BF5] shrink-0" />
          <select
            aria-label={isArabic ? "الولاية" : "Filtrer par wilaya"}
            value={filters.selectedWilaya}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, selectedWilaya: e.target.value }))
            }
            className="bg-transparent text-[13px] font-medium text-[#2A2640] outline-none cursor-pointer pr-1"
          >
            <option value="">
              {isArabic ? "كل الولايات" : "Toutes les wilayas"}
            </option>
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() =>
            setFilters((prev) => ({ ...prev, onlyVerified: !prev.onlyVerified }))
          }
          className={`h-11 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap border ${
            filters.onlyVerified
              ? "bg-[#6C3BF5] text-white border-[#6C3BF5] shadow-[0_6px_16px_rgba(108,59,245,0.28)]"
              : "bg-white text-[#2A2640] border-[#EAE8F5] shadow-[0_2px_10px_rgba(24,21,44,0.03)] hover:border-[#D4CEEE]"
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 ${
              filters.onlyVerified ? "text-white" : "text-[#6C3BF5]"
            }`}
          />
          <span>{isArabic ? "متاجر موثّقة" : "Boutiques vérifiées"}</span>
        </button>

        <div className="ml-auto flex items-center bg-white border border-[#EAE8F5] rounded-full p-1 shadow-[0_2px_10px_rgba(24,21,44,0.03)]">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Vue grille"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              viewMode === "grid"
                ? "bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] text-white shadow-[0_4px_12px_rgba(108,59,245,0.28)]"
                : "text-[#7D7896] hover:text-[#18152C]"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="Vue liste"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              viewMode === "list"
                ? "bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] text-white shadow-[0_4px_12px_rgba(108,59,245,0.28)]"
                : "text-[#7D7896] hover:text-[#18152C]"
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
