import React from "react";
import { LayoutGrid } from "lucide-react";
import { BrandImageLogo } from "../../domains/auto/data/brandLogosMap";
import { VehicleBodyType } from "../../domains/auto/auto.utils";

export interface OlmaAutoBrandBarProps {
  selectedBrand?: string;
  onSelectBrand: (brand?: string) => void;
  selectedBodyType?: VehicleBodyType;
  onSelectBodyType?: (bodyType?: VehicleBodyType) => void;
  onOpenBrandPicker: () => void;
  activeQuickFilters: {
    automatic: boolean;
    diesel: boolean;
    safia: boolean;
  };
  onToggleQuickFilter: (key: "automatic" | "diesel" | "safia") => void;
  selectedBudgetId?: string;
  onSelectBudget?: (budgetId?: string) => void;
}

const TOP_BRANDS = [
  "Renault",
  "Volkswagen",
  "Peugeot",
  "Hyundai",
  "Dacia",
  "Fiat",
  "Kia",
  "Toyota",
  "Seat",
  "Mercedes-Benz",
];

const BODY_FILTERS: { id: VehicleBodyType; label: string }[] = [
  { id: "citadine", label: "Citadines" },
  { id: "suv", label: "SUV & 4x4" },
  { id: "berline", label: "Berlines" },
  { id: "utilitaire", label: "Utilitaires" },
];

const BUDGET_TABS = [
  { id: "sub_350m", label: "< 350M" },
  { id: "350m_500m", label: "350M – 500M" },
  { id: "plus_500m", label: "+ 500M" },
];

export const OlmaAutoBrandBar: React.FC<OlmaAutoBrandBarProps> = ({
  selectedBrand,
  onSelectBrand,
  selectedBodyType,
  onSelectBodyType,
  onOpenBrandPicker,
  activeQuickFilters,
  onToggleQuickFilter,
  selectedBudgetId,
  onSelectBudget,
}) => {
  return (
    <div className="space-y-3">
      {/* Row 1: Brand Logos Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <button
          type="button"
          onClick={() => onSelectBrand(undefined)}
          className={`shrink-0 h-10 px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer border ${
            !selectedBrand
              ? "bg-[#111317] text-white border-[#111317]"
              : "bg-white text-[#111317] border-[#E2E5EB] hover:border-[#111317]"
          }`}
        >
          Toutes marques
        </button>

        {TOP_BRANDS.map((brand) => {
          const isSelected = selectedBrand?.toLowerCase() === brand.toLowerCase();
          return (
            <button
              key={brand}
              type="button"
              onClick={() => onSelectBrand(isSelected ? undefined : brand)}
              className={`shrink-0 h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer border ${
                isSelected
                  ? "bg-[#111317] text-white border-[#111317]"
                  : "bg-white text-[#111317] border-[#E2E5EB] hover:border-[#111317]"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                  isSelected ? "bg-white" : "bg-[#F6F7F9]"
                }`}
              >
                <BrandImageLogo brandName={brand} className="w-4 h-4 object-contain" />
              </span>
              <span>{brand}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenBrandPicker}
          className="shrink-0 h-10 px-3.5 rounded-xl text-xs font-extrabold bg-[#F6F7F9] text-[#111317] border border-[#E2E5EB] hover:border-[#111317] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-[#C81E2B]" />
          <span>Toutes les marques</span>
        </button>
      </div>

      {/* Row 2: Body Types, Budget Presets & Mechanical Quick Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {onSelectBodyType && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {BODY_FILTERS.map((body) => {
              const active = selectedBodyType === body.id;
              return (
                <button
                  key={body.id}
                  type="button"
                  onClick={() => onSelectBodyType(active ? undefined : body.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                    active
                      ? "bg-[#C81E2B] text-white border-[#C81E2B]"
                      : "bg-white text-[#5B6270] border-[#E2E5EB] hover:text-[#111317] hover:border-[#111317]"
                  }`}
                >
                  {body.label}
                </button>
              );
            })}
          </div>
        )}

        <span className="hidden sm:inline-block w-px h-5 bg-[#E2E5EB] mx-1" />

        {/* Technical quick filters */}
        <button
          type="button"
          onClick={() => onToggleQuickFilter("automatic")}
          className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
            activeQuickFilters.automatic
              ? "bg-[#111317] text-white border-[#111317]"
              : "bg-white text-[#5B6270] border-[#E2E5EB] hover:text-[#111317]"
          }`}
        >
          Boîte Auto
        </button>

        <button
          type="button"
          onClick={() => onToggleQuickFilter("diesel")}
          className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
            activeQuickFilters.diesel
              ? "bg-[#111317] text-white border-[#111317]"
              : "bg-white text-[#5B6270] border-[#E2E5EB] hover:text-[#111317]"
          }`}
        >
          Diesel
        </button>

        <button
          type="button"
          onClick={() => onToggleQuickFilter("safia")}
          className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
            activeQuickFilters.safia
              ? "bg-[#111317] text-white border-[#111317]"
              : "bg-white text-[#5B6270] border-[#E2E5EB] hover:text-[#111317]"
          }`}
        >
          Carte grise Safia
        </button>

        {onSelectBudget && (
          <>
            <span className="hidden md:inline-block w-px h-5 bg-[#E2E5EB] mx-1" />
            <div className="flex items-center gap-1.5 flex-wrap">
              {BUDGET_TABS.map((b) => {
                const active = selectedBudgetId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBudget(active ? undefined : b.id)}
                    className={`h-8 px-2.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer border ${
                      active
                        ? "bg-[#FDF2F3] text-[#C81E2B] border-[#C81E2B]"
                        : "bg-white text-[#5B6270] border-[#E2E5EB] hover:text-[#111317]"
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
