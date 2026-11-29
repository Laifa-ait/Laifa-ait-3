import React, { useMemo } from "react";
import { MapPin, Building, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ALGERIA_WILAYAS_69, getCommunesForWilaya } from "../../data/artisanGeo";

interface WilayaCommuneSelectorProps {
  selectedWilaya: string;
  selectedCommune: string;
  onWilayaChange: (wilaya: string, wilayaCode: string) => void;
  onCommuneChange: (commune: string) => void;
  required?: boolean;
  disabled?: boolean;
  wilayaLabel?: string;
  communeLabel?: string;
  layout?: "horizontal" | "vertical";
  className?: string;
  allowAllOption?: boolean;
  allOptionLabel?: string;
}

export const WilayaCommuneSelector: React.FC<WilayaCommuneSelectorProps> = ({
  selectedWilaya,
  selectedCommune,
  onWilayaChange,
  onCommuneChange,
  required = false,
  disabled = false,
  wilayaLabel,
  communeLabel,
  layout = "horizontal",
  className = "",
  allowAllOption = false,
  allOptionLabel,
}) => {
  const { t } = useTranslation();
  const resolvedWilayaLabel = wilayaLabel || t("oa.filter.wilaya_69", "Wilaya (69 Wilayas)");
  const resolvedCommuneLabel = communeLabel || t("oa.filter.commune", "Commune");
  const resolvedAllLabel = allOptionLabel || t("oa.catalog.all_wilayas", "Toutes les wilayas");

  const communes = useMemo(() => {
    if (!selectedWilaya) return [];
    return getCommunesForWilaya(selectedWilaya);
  }, [selectedWilaya]);

  const handleWilayaSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (!value) {
      onWilayaChange("", "");
      onCommuneChange("");
      return;
    }

    const found = ALGERIA_WILAYAS_69.find((w) => w.fullName === value || w.name === value);
    const code = found ? found.code : "";
    const name = found ? found.name : value;
    onWilayaChange(name, code);
    onCommuneChange("");
  };

  const selectCls =
    "w-full h-10 ps-3.5 pe-9 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-[var(--oa-ink)] text-xs font-medium focus:outline-none focus:border-[var(--oa-accent)] transition-colors appearance-none cursor-pointer disabled:bg-[var(--oa-surface-subtle)] disabled:text-[var(--oa-ink-muted)] disabled:cursor-not-allowed";

  return (
    <div
      className={`${
        layout === "horizontal" ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "space-y-3"
      } ${className}`}
    >
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
          <span>{resolvedWilayaLabel}</span>
          {required && <span className="text-rose-600">*</span>}
        </label>
        <div className="relative">
          <select
            id="artisan-select-wilaya"
            value={selectedWilaya}
            onChange={handleWilayaSelect}
            disabled={disabled}
            required={required}
            className={selectCls}
          >
            <option value="">
              {allowAllOption
                ? resolvedAllLabel
                : t("oa.filter.select_wilaya", "Sélectionner une wilaya...")}
            </option>
            {ALGERIA_WILAYAS_69.map((w) => (
              <option key={w.code} value={w.name}>
                {w.fullName}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--oa-ink-muted)]" />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)] flex items-center gap-1.5">
          <Building className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
          <span>{resolvedCommuneLabel}</span>
          {required && <span className="text-rose-600">*</span>}
        </label>
        <div className="relative">
          <select
            id="artisan-select-commune"
            value={selectedCommune}
            onChange={(e) => onCommuneChange(e.target.value)}
            disabled={disabled || !selectedWilaya || communes.length === 0}
            required={required}
            className={selectCls}
          >
            <option value="">
              {!selectedWilaya
                ? t("oa.filter.choose_wilaya_first", "Choisissez d'abord une wilaya")
                : allowAllOption
                ? t("oa.filter.all_communes", "Toutes les communes")
                : t("oa.filter.select_commune", "Sélectionner une commune...")}
            </option>
            {communes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--oa-ink-muted)]" />
        </div>
      </div>
    </div>
  );
};
