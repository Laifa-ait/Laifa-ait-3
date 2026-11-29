import React, { useState, useEffect } from "react";
import { X, SlidersHorizontal, RotateCcw } from "lucide-react";
import {
  VehicleFilterParams,
  VehicleFuel,
  VehicleTransmission,
} from "../../domains/auto/auto.types";
import { FUEL_LABELS, TRANSMISSION_LABELS } from "../../domains/auto/auto.utils";
import { WILAYAS_69 } from "../../domains/auto/auto.wilayas";
import { PaperFilterBlock, BodyFilterBlock } from "./AutoFilterSectionBlocks";

export interface AutoFilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: VehicleFilterParams;
  onApplyFilters: (next: VehicleFilterParams) => void;
  onResetFilters: () => void;
}

export const AutoFilterDrawer: React.FC<AutoFilterDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  onApplyFilters,
  onResetFilters,
}) => {
  const [draft, setDraft] = useState<VehicleFilterParams>(filters);

  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen, filters]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#111317]/60 backdrop-blur-xs" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E5EB] flex items-center justify-between bg-[#111317] text-white">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4.5 h-4.5 text-[#C81E2B]" />
            <h2 className="text-base font-black tracking-tight">Filtres avancés</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white cursor-pointer bg-transparent border-none"
            aria-label="Fermer les filtres"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Filter Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Wilaya */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B6270] mb-2">
              Wilaya
            </label>
            <select
              value={draft.wilayaId || ""}
              onChange={(e) => setDraft({ ...draft, wilayaId: e.target.value ? Number(e.target.value) : undefined })}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] focus:outline-none focus:border-[#111317]"
            >
              <option value="">Toutes les 69 Wilayas</option>
              {WILAYAS_69.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Budget Min / Max (Millions) */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B6270] mb-2">
              Budget (en Millions de centimes)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Min (ex: 200)"
                value={draft.minPrice ? Math.round(draft.minPrice / 10000) : ""}
                onChange={(e) =>
                  setDraft({ ...draft, minPrice: e.target.value ? Number(e.target.value) * 10000 : undefined })
                }
                className="h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] tabular-nums focus:outline-none focus:border-[#111317]"
              />
              <input
                type="number"
                placeholder="Max (ex: 550)"
                value={draft.maxPrice ? Math.round(draft.maxPrice / 10000) : ""}
                onChange={(e) =>
                  setDraft({ ...draft, maxPrice: e.target.value ? Number(e.target.value) * 10000 : undefined })
                }
                className="h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] tabular-nums focus:outline-none focus:border-[#111317]"
              />
            </div>
          </div>

          {/* Année Min & Kilométrage Max */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B6270] mb-2">
                Année min.
              </label>
              <input
                type="number"
                placeholder="ex: 2020"
                value={draft.minYear || ""}
                onChange={(e) => setDraft({ ...draft, minYear: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] tabular-nums focus:outline-none focus:border-[#111317]"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B6270] mb-2">
                Km max.
              </label>
              <input
                type="number"
                placeholder="ex: 80000"
                value={draft.maxMileage || ""}
                onChange={(e) =>
                  setDraft({ ...draft, maxMileage: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] tabular-nums focus:outline-none focus:border-[#111317]"
              />
            </div>
          </div>

          {/* Énergie */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B6270] mb-2">
              Motorisation / Énergie
            </label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FUEL_LABELS) as VehicleFuel[]).map((fuel) => {
                const active = draft.fuel === fuel;
                return (
                  <button
                    key={fuel}
                    type="button"
                    onClick={() => setDraft({ ...draft, fuel: active ? undefined : fuel })}
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#111317] text-white border-[#111317]"
                        : "bg-white text-[#5B6270] border-[#E2E5EB] hover:border-[#111317] hover:text-[#111317]"
                    }`}
                  >
                    {FUEL_LABELS[fuel]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Boîte de vitesses */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B6270] mb-2">
              Boîte de vitesses
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(TRANSMISSION_LABELS) as VehicleTransmission[]).map((t) => {
                const active = draft.transmission === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDraft({ ...draft, transmission: active ? undefined : t })}
                    className={`h-11 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#111317] text-white border-[#111317]"
                        : "bg-white text-[#5B6270] border-[#E2E5EB] hover:border-[#111317] hover:text-[#111317]"
                    }`}
                  >
                    {TRANSMISSION_LABELS[t]}
                  </button>
                );
              })}
            </div>
          </div>

          <PaperFilterBlock
            selected={draft.paperStatus}
            onSelect={(paperStatus) => setDraft({ ...draft, paperStatus })}
          />

          <BodyFilterBlock
            selected={draft.bodyCondition}
            onSelect={(bodyCondition) => setDraft({ ...draft, bodyCondition })}
          />
        </div>

        {/* Sticky Footer Actions */}
        <div className="p-4 border-t border-[#E2E5EB] bg-white flex items-center gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="h-11 px-4 rounded-xl bg-[#F6F7F9] hover:bg-[#E2E5EB] text-[#111317] text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer border-none"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={() => onApplyFilters(draft)}
            className="flex-1 h-11 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-sm font-extrabold transition-colors cursor-pointer border-none"
          >
            Appliquer les filtres
          </button>
        </div>
      </div>
    </div>
  );
};
