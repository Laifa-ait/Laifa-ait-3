import React from "react";
import { AutoPartCategory } from "../../../domains/auto/autoParts.types";
import { Wrench, Shield, Lightbulb, Disc, Layers, Sofa, Car, Flame } from "lucide-react";

interface AutoPartCategoriesBarProps {
  selectedCategory?: AutoPartCategory;
  isJunkYardOnly: boolean;
  onSelectCategory: (cat?: AutoPartCategory) => void;
  onToggleJunkYard: (enabled: boolean) => void;
}

const CATEGORIES: { id: AutoPartCategory | "all"; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "all", label: "Toutes les pièces", icon: Layers },
  { id: "moteur", label: "Moteur & Boîte", icon: Flame },
  { id: "optique", label: "Optiques & Phares", icon: Lightbulb },
  { id: "carrosserie", label: "Carrosserie", icon: Shield },
  { id: "freinage", label: "Freinage", icon: Disc },
  { id: "suspension", label: "Suspension", icon: Wrench },
  { id: "habitacle", label: "Habitacle", icon: Sofa },
  { id: "casse_depecage", label: "Casse / Dépeçage", icon: Car },
];

export const AutoPartCategoriesBar: React.FC<AutoPartCategoriesBarProps> = ({
  selectedCategory,
  isJunkYardOnly,
  onSelectCategory,
  onToggleJunkYard,
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-[#E2E5EB] rounded-2xl p-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-0.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = (!selectedCategory && cat.id === "all") || selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id === "all" ? undefined : (cat.id as AutoPartCategory))}
              className={`flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                isSelected
                  ? "bg-[#111317] text-white border-[#111317]"
                  : "bg-[#F6F7F9] text-[#5B6270] border-transparent hover:border-[#E2E5EB] hover:text-[#111317]"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-[#F87171]" : ""}`} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      <div className="shrink-0 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2E5EB] sm:pl-3">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isJunkYardOnly}
            onChange={(e) => onToggleJunkYard(e.target.checked)}
            className="w-4 h-4 rounded accent-[#C81E2B] cursor-pointer"
          />
          <span className="text-xs font-extrabold text-[#111317]">
            Casse Auto uniquement
          </span>
        </label>
      </div>
    </div>
  );
};
