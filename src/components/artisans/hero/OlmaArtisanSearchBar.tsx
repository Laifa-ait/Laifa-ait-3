import React from "react";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  X,
  LocateFixed,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type LocationSearchResult,
  searchWilayasQuick,
  searchAlgerianLocationsLazy,
} from "../../../data/algerianCommunesLazy";
import { ALGERIA_WILAYAS } from "../../../constants/wilayas";
import { ARTISAN_UI } from "../design/artisanTheme";

interface OlmaArtisanSearchBarProps {
  whatTerm: string;
  whereTerm: string;
  isLocating: boolean;
  isSearching?: boolean;
  isInstantOpen?: boolean;
  activeFiltersCount?: number;
  onWhatChange: (val: string) => void;
  onWhatFocus?: () => void;
  onWhatClear: () => void;
  onWhereChange: (val: string) => void;
  onWhereClear: () => void;
  onQuickLocate: () => void;
  onOpenFilters: () => void;
  onSubmit: () => void;
  onWhatKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onWhereFocus: (results: LocationSearchResult[]) => void;
}

export const OlmaArtisanSearchBar: React.FC<OlmaArtisanSearchBarProps> = ({
  whatTerm,
  whereTerm,
  isLocating,
  isSearching = false,
  isInstantOpen = false,
  activeFiltersCount = 0,
  onWhatChange,
  onWhatFocus,
  onWhatClear,
  onWhereChange,
  onWhereClear,
  onQuickLocate,
  onOpenFilters,
  onSubmit,
  onWhatKeyDown,
  onKeyDown,
  onWhereFocus,
}) => {
  const { t } = useTranslation();

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl p-2 border border-white/15 shadow-[var(--oa-shadow-pill)] flex flex-col sm:flex-row sm:items-center gap-2 transition-all duration-150 focus-within:border-[#F2A900] focus-within:ring-2 focus-within:ring-[#F2A900]/35">
      {/* Field 1: Trade or service query */}
      <div className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 h-11">
        {isSearching ? (
          <Loader2 className="w-4 h-4 text-[#F2A900] animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <Search className="w-4 h-4 text-[var(--oa-accent)] shrink-0" aria-hidden="true" />
        )}
        <input
          type="text"
          role="combobox"
          aria-expanded={isInstantOpen}
          aria-autocomplete="list"
          aria-controls="artisan-instant-search-listbox"
          placeholder={t("search_what_artisan_placeholder", "Plombier, électricien, peinture...")}
          value={whatTerm}
          onChange={(e) => onWhatChange(e.target.value)}
          onFocus={onWhatFocus}
          onKeyDown={onWhatKeyDown || onKeyDown}
          className="w-full text-sm text-[var(--oa-ink)] placeholder:text-[var(--oa-ink-muted)]/75 focus:outline-none bg-transparent"
          aria-label={t("search_what_artisan_placeholder", "Métier ou besoin recherché")}
        />
        {whatTerm && (
          <button
            type="button"
            onClick={onWhatClear}
            className="p-1 text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] rounded cursor-pointer shrink-0"
            title={t("search_clear", "Effacer")}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Hairline divider */}
      <div className="h-px w-full sm:w-px sm:h-6 bg-[var(--oa-border)] shrink-0" aria-hidden="true" />

      {/* Field 2: Wilaya / Commune (accessible on BOTH mobile and desktop) */}
      <div className="flex-1 sm:flex-[0.85] min-w-0 flex items-center gap-2 px-2.5 h-10 sm:h-11 relative">
        <MapPin className="w-4 h-4 text-[var(--oa-ink-muted)] shrink-0" aria-hidden="true" />
        <input
          type="text"
          placeholder={t("search_where_placeholder", "Wilaya ou commune")}
          list="artisan-algeria-wilayas"
          value={whereTerm}
          onChange={(e) => onWhereChange(e.target.value)}
          onFocus={() => {
            const trimmed = whereTerm.trim();
            if (trimmed.length >= 2) {
              onWhereFocus(searchWilayasQuick(trimmed, 8));
              void searchAlgerianLocationsLazy(trimmed, 8).then(onWhereFocus);
            }
          }}
          onKeyDown={onKeyDown}
          className="w-full text-sm text-[var(--oa-ink)] placeholder:text-[var(--oa-ink-muted)]/75 focus:outline-none bg-transparent"
          aria-label={t("search_where_placeholder", "Localisation souhaitée")}
        />
        <datalist id="artisan-algeria-wilayas">
          {ALGERIA_WILAYAS.map((w) => (
            <option key={w.code} value={w.name}>
              {w.code} - {w.name} {w.name_ar ? `(${w.name_ar})` : ""}
            </option>
          ))}
        </datalist>

        {whereTerm ? (
          <button
            type="button"
            onClick={onWhereClear}
            className="p-1 text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] rounded cursor-pointer shrink-0"
            title={t("search_clear", "Effacer")}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onQuickLocate}
            disabled={isLocating}
            className="p-1.5 text-[var(--oa-ink-muted)] hover:text-[var(--oa-accent)] rounded-md cursor-pointer shrink-0 transition-colors"
            title={t("search_geolocate_title", "Ma position")}
            aria-label={t("search_geolocate_title", "Ma position")}
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--oa-accent)]" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
        <button
          type="button"
          onClick={onOpenFilters}
          className="relative h-10 sm:h-11 w-10 sm:w-11 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[#e5e2da] text-[var(--oa-ink)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title={t("search_filters_button", "Filtres avancés")}
          aria-label={t("search_filters_button", "Filtres avancés")}
        >
          <SlidersHorizontal className="w-4 h-4" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1 -end-1 w-4 h-4 rounded bg-[var(--oa-accent)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {activeFiltersCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onSubmit}
          className={`${ARTISAN_UI.primaryBtn} flex-1 sm:flex-initial h-10 sm:h-11 px-5 text-[13px]`}
        >
          <span>{t("oa.search.btn", "Rechercher")}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
};
