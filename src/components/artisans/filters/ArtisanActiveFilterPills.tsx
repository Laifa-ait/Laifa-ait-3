import React from "react";
import { X, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanFilterOptions } from "./OlmaArtisanFilterModal";
import { ArtisanTrade } from "../../../types/artisan";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanActiveFilterPillsProps {
  filters: ArtisanFilterOptions;
  trades: ArtisanTrade[];
  onRemoveFilter: (key: keyof ArtisanFilterOptions) => void;
  onResetAll: () => void;
}

export const ArtisanActiveFilterPills: React.FC<ArtisanActiveFilterPillsProps> = ({
  filters,
  trades,
  onRemoveFilter,
  onResetAll,
}) => {
  const { t, i18n } = useTranslation();
  const pills: { key: keyof ArtisanFilterOptions; label: string }[] = [];

  if (filters.tradeId) {
    const tradeObj = trades.find((tr) => tr.id === filters.tradeId);
    pills.push({
      key: "tradeId",
      label: tradeObj
        ? localizeTradeName(tradeObj.id, tradeObj.name, i18n.language)
        : t("oa.filter.selected_trade", "Métier sélectionné"),
    });
  }

  if (filters.wilaya) {
    pills.push({
      key: "wilaya",
      label: `${t("oa.filter.wilaya", "Wilaya")}: ${filters.wilaya}`,
    });
  }

  if (filters.commune) {
    pills.push({
      key: "commune",
      label: `${t("oa.filter.commune", "Commune")}: ${filters.commune}`,
    });
  }

  if (filters.q) {
    pills.push({
      key: "q",
      label: `"${filters.q}"`,
    });
  }

  if (filters.availableOnly) {
    pills.push({
      key: "availableOnly",
      label: t("oa.filter.available_now", "Disponible immédiatement"),
    });
  }

  if (filters.minRating) {
    pills.push({
      key: "minRating",
      label: `★ ${filters.minRating}+`,
    });
  }

  if (pills.length === 0) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap py-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        {pills.map((pill) => (
          <span
            key={pill.key}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--oa-surface)] border border-[#F2A900] text-[var(--oa-ink)] transition-colors"
          >
            <span>{pill.label}</span>
            <button
              type="button"
              onClick={() => onRemoveFilter(pill.key)}
              className="p-0.5 rounded-md hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] transition-colors cursor-pointer"
              aria-label={`${t("oa.filter.remove_filter", "Supprimer le filtre")} ${pill.label}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={onResetAll}
        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--oa-ink-muted)] hover:text-[var(--oa-accent)] transition-colors cursor-pointer ms-1"
      >
        <RotateCcw className="w-3 h-3" />
        <span>{t("oa.filter.clear", "Tout effacer")}</span>
      </button>
    </div>
  );
};
