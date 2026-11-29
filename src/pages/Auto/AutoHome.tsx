import React, { useState } from "react";
import { ArrowUpDown, RotateCcw, Car, X } from "lucide-react";
import { VehicleFilterParams } from "../../domains/auto/auto.types";
import { useAutoCatalog } from "../../hooks/useAutoCatalog";
import { AutoHeroShowroom } from "../../components/Auto/AutoHeroShowroom";
import { OlmaAutoBrandBar } from "../../components/Auto/OlmaAutoBrandBar";
import { VehicleCard } from "../../components/Auto/VehicleCard";
import { AutoFilterDrawer } from "../../components/Auto/AutoFilterDrawer";
import { AutoBrandPickerModal } from "../../components/Auto/AutoBrandPickerModal";
import { AutoCompareBar } from "../../components/Auto/AutoCompareBar";
import { AutoTrustSection } from "../../components/Auto/AutoTrustSection";
import { OlmaAutoFooter } from "../../components/Auto/OlmaAutoFooter";

export const AutoHome: React.FC = () => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isBrandPickerOpen, setIsBrandPickerOpen] = useState(false);

  const {
    loading,
    query,
    setQuery,
    bodyType,
    setBodyType,
    budgetId,
    setBudgetId,
    filters,
    setFilters,
    allSourceVehicles,
    displayedVehicles,
    activeFilterCount,
    handleSelectBudget,
    handleResetAll,
  } = useAutoCatalog();

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111317] flex flex-col">
      {/* Section 1: Editorial Split Showroom Hero with Real-Time Search */}
      <AutoHeroShowroom
        totalCount={allSourceVehicles.length}
        searchProps={{
          query,
          onQueryChange: setQuery,
          wilayaId: filters.wilayaId,
          onWilayaChange: (wilayaId) => setFilters((prev) => ({ ...prev, wilayaId })),
          activeFilterCount,
          onOpenFilters: () => setIsFilterOpen(true),
          onSelectBrandModel: (brand, model) => {
            setFilters((prev) => ({ ...prev, brand }));
            setQuery(model ? `${brand} ${model}` : "");
          },
          vehicles: allSourceVehicles,
        }}
      />

      {/* Section 2: Interactive Filters & Showroom Vehicle Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <OlmaAutoBrandBar
          selectedBrand={filters.brand}
          onSelectBrand={(brand) => setFilters((prev) => ({ ...prev, brand }))}
          selectedBodyType={bodyType}
          onSelectBodyType={setBodyType}
          onOpenBrandPicker={() => setIsBrandPickerOpen(true)}
          activeQuickFilters={{
            automatic: filters.transmission === "automatique",
            diesel: filters.fuel === "diesel",
            safia: filters.paperStatus === "safia",
          }}
          onToggleQuickFilter={(key) => {
            if (key === "automatic") {
              setFilters((p) => ({
                ...p,
                transmission: p.transmission === "automatique" ? undefined : "automatique",
              }));
            } else if (key === "diesel") {
              setFilters((p) => ({ ...p, fuel: p.fuel === "diesel" ? undefined : "diesel" }));
            } else if (key === "safia") {
              setFilters((p) => ({ ...p, paperStatus: p.paperStatus === "safia" ? undefined : "safia" }));
            }
          }}
          selectedBudgetId={budgetId}
          onSelectBudget={handleSelectBudget}
        />

        {/* Results Header & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E5EB]">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-[#111317]">
              Véhicules disponibles
            </h2>
            <span className="text-xs font-bold text-[#5B6270] tabular-nums">
              {displayedVehicles.length} résultat{displayedVehicles.length > 1 ? "s" : ""}
            </span>
            {(activeFilterCount > 0 || query.trim()) && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C81E2B] hover:underline cursor-pointer bg-transparent border-none"
              >
                <X className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#5B6270]" />
            <select
              value={filters.sort || "date_desc"}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as VehicleFilterParams["sort"],
                }))
              }
              aria-label="Trier les véhicules"
              className="h-9 pl-3 pr-7 rounded-xl bg-white border border-[#E2E5EB] text-xs font-bold text-[#111317] focus:outline-none focus:border-[#111317] cursor-pointer"
            >
              <option value="date_desc">Plus récentes</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
              <option value="mileage_asc">Kilométrage croissant</option>
              <option value="year_desc">Année la plus récente</option>
            </select>
          </div>
        </div>

        {/* 3-Column Showroom Grid */}
        {loading && allSourceVehicles.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-[#E2E5EB] overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-[#E2E5EB]" />
                <div className="p-4 space-y-3">
                  <div className="h-4 w-3/4 bg-[#E2E5EB] rounded" />
                  <div className="h-3 w-1/2 bg-[#F1F3F6] rounded" />
                  <div className="h-6 w-1/3 bg-[#E2E5EB] rounded mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedVehicles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E5EB] py-16 px-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#F6F7F9] mx-auto flex items-center justify-center text-[#5B6270]">
              <Car className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-[#111317]">
                Aucun véhicule ne correspond à ces critères
              </h3>
              <p className="text-sm text-[#5B6270] max-w-md mx-auto">
                Essayez d&apos;élargir votre budget, de changer de wilaya ou de réinitialiser les filtres.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#111317] hover:bg-[#C81E2B] text-white text-xs font-extrabold transition-colors cursor-pointer border-none"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Afficher tout le catalogue</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedVehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </div>
        )}
      </main>

      {/* Section 3: Flagship Services (Argus, Pièces) & Charte Safia */}
      <AutoTrustSection />

      {/* Section 4: Editorial Footer */}
      <OlmaAutoFooter />

      <AutoFilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onApplyFilters={(next) => {
          setBudgetId(undefined);
          setFilters((prev) => ({ ...prev, ...next }));
          setIsFilterOpen(false);
        }}
        onResetFilters={() => {
          handleResetAll();
          setIsFilterOpen(false);
        }}
      />

      <AutoBrandPickerModal
        isOpen={isBrandPickerOpen}
        onClose={() => setIsBrandPickerOpen(false)}
        selectedBrand={filters.brand}
        onSelectBrand={(brand) => {
          setFilters((prev) => ({ ...prev, brand }));
          setIsBrandPickerOpen(false);
        }}
      />

      <AutoCompareBar />
    </div>
  );
};

export default AutoHome;
