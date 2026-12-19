import React, { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, SlidersHorizontal, X, ArrowUpRight, Car } from "lucide-react";
import { WILAYAS_69 } from "../../domains/auto/auto.wilayas";
import { searchBrandsAndModels } from "../../domains/auto/auto.brands";
import { VehicleCatalogItemDto } from "../../domains/auto/auto.types";
import { formatPriceMillions } from "../../domains/auto/auto.utils";
import { BrandImageLogo } from "../../domains/auto/data/brandLogosMap";

export interface OlmaAutoSearchBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  wilayaId?: number;
  onWilayaChange: (wilayaId?: number) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  onSelectBrandModel?: (brand: string, model?: string) => void;
  vehicles?: VehicleCatalogItemDto[];
  variant?: "dark" | "light";
}

export const OlmaAutoSearchBar: React.FC<OlmaAutoSearchBarProps> = ({
  query = "",
  onQueryChange = () => {},
  wilayaId,
  onWilayaChange = () => {},
  activeFilterCount = 0,
  onOpenFilters = () => {},
  onSelectBrandModel,
  vehicles = [],
  variant = "light",
}) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const trimmed = (query ?? "").trim();

  const brandSuggestions = useMemo(() => {
    if (!trimmed) return [];
    return searchBrandsAndModels(trimmed, 5);
  }, [trimmed]);

  const vehicleSuggestions = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return vehicles
      .filter((v) =>
        `${v.title} ${v.brand} ${v.model} ${v.wilayaName} ${v.year}`.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [trimmed, vehicles]);

  const showDropdown = isOpen && trimmed.length > 0 && (brandSuggestions.length > 0 || vehicleSuggestions.length > 0);
  const isDark = variant === "dark";

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl border transition-all ${
          isDark
            ? "bg-white border-white/15 shadow-2xl shadow-black/40"
            : "bg-white border-[#E2E5EB] shadow-sm"
        }`}
      >
        {/* Live Search Input */}
        <div className="relative flex-1 flex items-center min-w-0">
          <Search className="w-4.5 h-4.5 text-[#5B6270] absolute start-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              onQueryChange(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setIsOpen(false);
            }}
            placeholder="Rechercher une marque, un modèle (Golf 8, Clio 5, Tucson)..."
            aria-label="Rechercher un véhicule en temps réel"
            className="w-full h-11 min-h-[44px] ps-10 pe-9 bg-transparent text-sm font-semibold text-[#111317] placeholder:text-[#7A8291] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                setIsOpen(false);
              }}
              className="absolute end-2 w-7 h-7 rounded-lg flex items-center justify-center text-[#5B6270] hover:bg-[#F6F7F9] hover:text-[#111317] cursor-pointer bg-transparent border-none"
              aria-label="Effacer la recherche"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Divider on desktop */}
        <div className="hidden sm:block w-px h-7 bg-[#E2E5EB]" />

        {/* Wilaya Selector & Filters */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-44">
            <MapPin className="w-4 h-4 text-[#5B6270] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={wilayaId || ""}
              onChange={(e) => onWilayaChange(e.target.value ? Number(e.target.value) : undefined)}
              aria-label="Filtrer par Wilaya"
              className="w-full h-11 min-h-[44px] ps-9 pe-7 rounded-xl bg-[#F6F7F9] border border-transparent hover:border-[#E2E5EB] text-xs font-bold text-[#111317] focus:outline-none focus:border-[#111317] cursor-pointer appearance-none"
            >
              <option value="">69 Wilayas</option>
              {WILAYAS_69.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenFilters}
            className={`relative h-11 min-h-[44px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-colors cursor-pointer shrink-0 border ${
              activeFilterCount > 0
                ? "bg-[#111317] text-white border-[#111317]"
                : "bg-[#F6F7F9] text-[#111317] border-transparent hover:border-[#E2E5EB]"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtres</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-[#C81E2B] text-white text-[10px] font-black flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Real-time Autocomplete Dropdown */}
      {showDropdown && (
        <div className="absolute start-0 end-0 top-[calc(100%+8px)] z-50 bg-white rounded-2xl border border-[#E2E5EB] shadow-2xl overflow-hidden text-start">
          {brandSuggestions.length > 0 && (
            <div className="p-2.5 border-b border-[#E2E5EB]">
              <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#5B6270]">
                Marques &amp; Modèles
              </div>
              <div className="mt-1 space-y-0.5">
                {brandSuggestions.map((item) => (
                  <button
                    key={`${item.brandId}-${item.model}`}
                    type="button"
                    onClick={() => {
                      const label = item.matchedOn === "brand" ? item.brand : `${item.brand} ${item.model}`;
                      onQueryChange(label);
                      if (onSelectBrandModel) {
                        onSelectBrandModel(item.brand, item.matchedOn === "model" ? item.model : undefined);
                      }
                      setIsOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl hover:bg-[#F6F7F9] flex items-center justify-between transition-colors cursor-pointer bg-transparent border-none text-start"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#F6F7F9] border border-[#E2E5EB] flex items-center justify-center shrink-0">
                        <BrandImageLogo brandName={item.brand} className="w-4.5 h-4.5 object-contain" />
                      </span>
                      <span className="text-sm font-bold text-[#111317]">
                        {item.brand}
                        {item.matchedOn === "model" && item.model ? (
                          <span className="text-[#5B6270] font-semibold"> · {item.model}</span>
                        ) : null}
                      </span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#9AA1AE]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {vehicleSuggestions.length > 0 && (
            <div className="p-2.5">
              <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#5B6270]">
                Annonces disponibles ({vehicleSuggestions.length})
              </div>
              <div className="mt-1 space-y-1">
                {vehicleSuggestions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      navigate(`/auto/vehicules/${v.id}`);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl hover:bg-[#F6F7F9] flex items-center justify-between gap-3 transition-colors cursor-pointer bg-transparent border-none text-start"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-9 rounded-lg overflow-hidden bg-[#111317] shrink-0 flex items-center justify-center">
                        {v.primaryImageUrl ? (
                          <img src={v.primaryImageUrl} alt={v.title} className="w-full h-full object-cover" />
                        ) : (
                          <Car className="w-4 h-4 text-neutral-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111317] truncate">{v.title}</p>
                        <p className="text-[11px] font-semibold text-[#5B6270] tabular-nums">
                          {v.year} · {v.wilayaName}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#C81E2B] shrink-0 tabular-nums">
                      {formatPriceMillions(v.price)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
