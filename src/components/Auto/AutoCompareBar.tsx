import React from "react";
import { useNavigate } from "react-router-dom";
import { Scale, X, ArrowRight } from "lucide-react";
import { useVehicleComparison } from "../../hooks/useVehicleComparison";

export const AutoCompareBar: React.FC = () => {
  const navigate = useNavigate();
  const { comparedVehicles, count, removeFromCompare, clearComparison } = useVehicleComparison();

  if (count === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 z-40 pointer-events-none">
      <div className="max-w-3xl mx-auto pointer-events-auto bg-[#111317] text-white rounded-2xl border border-white/15 shadow-2xl px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#C81E2B] text-white flex items-center justify-center shrink-0">
            <Scale className="w-4.5 h-4.5" />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide min-w-0">
            {comparedVehicles.map((v) => (
              <div
                key={v.id}
                className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#1D2129] border border-white/10 text-xs font-bold shrink-0"
              >
                <span className="truncate max-w-[115px]">{v.brand} {v.model}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(v.id)}
                  className="p-0.5 rounded hover:bg-white/10 text-neutral-400 hover:text-white cursor-pointer bg-transparent border-none"
                  aria-label={`Retirer ${v.title}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={clearComparison}
            className="h-9 px-3 rounded-xl text-xs font-bold text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer bg-transparent border-none"
          >
            Vider
          </button>
          <button
            type="button"
            onClick={() => navigate("/auto/comparer")}
            className="h-9 px-4 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer border-none"
          >
            <span>Comparer ({count})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
