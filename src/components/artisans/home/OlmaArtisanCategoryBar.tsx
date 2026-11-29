import React from "react";
import { Check, Clock, Star, SlidersHorizontal, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanFilterOptions } from "../filters/OlmaArtisanFilterModal";

interface OlmaArtisanCategoryBarProps {
  filters: ArtisanFilterOptions;
  onToggleAvailable: () => void;
  onToggleTopRated: () => void;
  onChangeSort: (sort: "recent" | "rating" | "experience") => void;
  onResetAll: () => void;
}

export const OlmaArtisanCategoryBar: React.FC<OlmaArtisanCategoryBarProps> = ({
  filters,
  onToggleAvailable,
  onToggleTopRated,
  onChangeSort,
  onResetAll,
}) => {
  const { t } = useTranslation();
  const isAvailable = Boolean(filters.availableOnly);
  const isTopRated = Boolean(filters.minRating && filters.minRating >= 4.5);
  const hasActiveFilters = Boolean(
    filters.q ||
      filters.tradeId ||
      filters.wilaya ||
      filters.commune ||
      filters.availableOnly ||
      filters.minRating
  );

  return (
    <div className="w-full overflow-x-auto scrollbar-none touch-pan-x">
      <div className="flex items-center gap-2 py-1">
        <button
          type="button"
          onClick={onToggleAvailable}
          className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
            isAvailable
              ? "bg-amber-50 border-amber-500 text-slate-950 font-semibold"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {isAvailable ? (
            <Check className="w-3.5 h-3.5 text-amber-600 stroke-[2.5]" />
          ) : (
            <Clock className="w-3.5 h-3.5 text-slate-500" />
          )}
          <span>{t("oa.filter.available_today", "Disponible aujourd'hui")}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTopRated}
          className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
            isTopRated
              ? "bg-amber-50 border-amber-500 text-slate-950 font-semibold"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {isTopRated ? (
            <Check className="w-3.5 h-3.5 text-amber-600 stroke-[2.5]" />
          ) : (
            <Star className="w-3.5 h-3.5 text-amber-500" />
          )}
          <span>{t("oa.filter.rating_45", "4.5★ et plus")}</span>
        </button>

        <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 shrink-0">
          <SlidersHorizontal className="w-3 h-3 text-slate-400" />
          <select
            value={filters.sort || "rating"}
            onChange={(e) =>
              onChangeSort(e.target.value as "recent" | "rating" | "experience")
            }
            aria-label={t("oa.filter.sort_artisans_aria", "Trier les artisans")}
            className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none cursor-pointer pe-1"
          >
            <option value="rating">{t("oa.catalog.sort_rating", "Mieux notés")}</option>
            <option value="experience">{t("oa.catalog.sort_experience", "Plus expérimentés")}</option>
            <option value="recent">{t("oa.catalog.sort_recent", "Plus récents")}</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetAll}
            className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t("oa.catalog.reset", "Réinitialiser")}</span>
          </button>
        )}
      </div>
    </div>
  );
};
