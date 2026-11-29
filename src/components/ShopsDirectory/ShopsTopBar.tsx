import React from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, ChevronLeft, MapPin, User } from "lucide-react";
import { ALGERIA_WILAYAS } from "../../constants";
import { useAuth } from "../../context/AuthContext";
import { ShopsFilterState } from "../../types/shopsDirectory";

interface ShopsTopBarProps {
  filters: ShopsFilterState;
  setFilters: React.Dispatch<React.SetStateAction<ShopsFilterState>>;
  isArabic: boolean;
}

export const ShopsTopBar: React.FC<ShopsTopBarProps> = ({
  filters,
  setFilters,
  isArabic,
}) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const userInitial =
    (currentUser?.displayName || currentUser?.email || "O").charAt(0).toUpperCase();

  return (
    <nav
      aria-label={isArabic ? "شريط التنقل العلوي" : "Navigation des boutiques"}
      className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-[#EFEFF6]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Retour Olmart + Barre de recherche rapide */}
        <div className="flex items-center gap-2.5 flex-1 max-w-md min-w-0">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label={isArabic ? "العودة إلى الرئيسية" : "Retour à l'accueil Olmart"}
            className="w-9 h-9 rounded-full bg-[#F4F3FA] hover:bg-[#EAE7F8] text-[#18152C] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          </button>

          <div className="flex-1 flex items-center h-10 rounded-full bg-[#F4F3FA] border border-transparent focus-within:bg-white focus-within:border-[#7B4BFF]/40 focus-within:ring-2 focus-within:ring-[#7B4BFF]/15 px-3.5 transition-all min-w-0">
            <Search className="w-4 h-4 text-[#7D7896] shrink-0" />
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
              }
              placeholder={
                isArabic
                  ? "ابحث عن متجر أو بائع..."
                  : "Rechercher une boutique, un vendeur..."
              }
              className="w-full bg-transparent px-2.5 text-[13.5px] text-[#18152C] placeholder-[#8E89A6] outline-none min-w-0"
            />
            {filters.searchQuery && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, searchQuery: "" }))}
                aria-label="Effacer"
                className="p-0.5 text-[#8E89A6] hover:text-[#18152C] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sélecteur Wilaya rapide (desktop) + Compte */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center h-10 rounded-full bg-[#F4F3FA] hover:bg-[#ECEAF7] px-3.5 gap-1.5 transition-colors">
            <MapPin className="w-3.5 h-3.5 text-[#6C3BF5] shrink-0" />
            <select
              aria-label={isArabic ? "الولاية" : "Wilaya"}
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
            onClick={() => navigate(currentUser ? "/dashboard/buyer" : "/auth")}
            className="h-10 pl-1.5 pr-3 rounded-full bg-[#F4F3FA] hover:bg-[#EAE7F8] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#7B4BFF] to-[#5B2CF5] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
              {currentUser ? userInitial : <User className="w-3.5 h-3.5" />}
            </span>
            <span className="hidden sm:inline text-[13px] font-semibold text-[#18152C] max-w-[110px] truncate">
              {currentUser?.displayName ||
                (isArabic ? "حسابي" : "Connexion")}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
