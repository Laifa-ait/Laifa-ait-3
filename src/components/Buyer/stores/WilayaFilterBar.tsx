import React from "react";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ALGERIA_WILAYAS } from "../../../constants/wilayas";

const WILAYA_AR_MAP = new Map<string, string>(
  ALGERIA_WILAYAS.filter((w): w is typeof w & { name_ar: string } => Boolean(w.name_ar)).map((w) => [
    w.name.toLowerCase(),
    w.name_ar,
  ])
);

interface WilayaFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedWilaya: string;
  onWilayaSelect: (w: string) => void;
  popularWilayas: string[];
}

export const WilayaFilterBar: React.FC<WilayaFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedWilaya,
  onWilayaSelect,
  popularWilayas,
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith("ar");

  const getWilayaLabel = (wil: string) => {
    if (!isAr) return wil;
    if (wil === "Tous" || wil === "Toutes") return t("all", "الكل");
    return WILAYA_AR_MAP.get(wil.toLowerCase()) || wil;
  };

  return (
    <div className="space-y-3">
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#5f6368] absolute start-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("Rechercher une boutique, artisan, wilaya...")}
          className="w-full ps-10 pe-9 py-2.5 bg-white border border-[#dadce0] rounded-full text-xs sm:text-sm outline-none focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20 text-[#202124]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label={t("Effacer la recherche")}
            className="absolute end-3 top-1/2 -translate-y-1/2 text-[#5f6368] hover:text-[#202124] border-none bg-transparent cursor-pointer p-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {popularWilayas.map((wil) => {
          const isSelected = selectedWilaya === wil;
          return (
            <button
              key={wil}
              type="button"
              onClick={() => onWilayaSelect(wil)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer border ${
                isSelected
                  ? "bg-[#e8f0fe] border-[#1a73e8] text-[#1a73e8]"
                  : "bg-white border-[#dadce0] text-[#5f6368] hover:bg-[#f8fafd]"
              }`}
            >
              {getWilayaLabel(wil)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
