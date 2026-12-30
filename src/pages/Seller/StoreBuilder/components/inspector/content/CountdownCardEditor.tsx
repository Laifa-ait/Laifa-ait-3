import React from "react";
import { Calendar, Clock, Palette, RefreshCw } from "lucide-react";
import { CountdownBannerStyle } from "../../../../../../components/Store/sections/ProductFeedEcommerceWidgets";
import { CountdownPreviewStylesGrid } from "./CountdownPreviewStylesGrid";
import { DEFAULT_MODERN_THEME } from "../../../constants/studioThemeDefaults";

interface CountdownCardEditorProps {
  settings: Record<string, unknown>;
  onSettingsChange: (
    fieldOrPatch: string | Record<string, unknown>,
    value?: unknown
  ) => void;
  inputClass: string;
  labelClass: string;
}

const QUICK_DURATIONS = [
  { label: "+24h", hours: 24 },
  { label: "+48h", hours: 48 },
  { label: "+3 Jours", hours: 72 },
  { label: "+7 Jours", hours: 168 },
];

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const CountdownCardEditor: React.FC<CountdownCardEditorProps> = ({
  settings,
  onSettingsChange,
  inputClass,
  labelClass,
}) => {
  const showCountdown = Boolean(settings.showCountdown);
  const activeStyle = (settings.countdownStyle as CountdownBannerStyle) || "dark-pro";
  const showStockProgress = Boolean(settings.showStockProgress);
  const hasCustomColor = Boolean(
    settings.countdownBgColor || settings.countdownAccentColor || settings.countdownTextColor
  );
  const endDateIso = typeof settings.countdownEndDate === "string" ? settings.countdownEndDate : "";

  const applyQuickDuration = (hours: number) => {
    const target = new Date(Date.now() + hours * 3600 * 1000).toISOString();
    onSettingsChange({ showCountdown: true, countdownEndDate: target });
  };

  return (
    <div className="space-y-4 select-none">
      <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
              showCountdown ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)]" : "bg-[var(--studio-surface-muted)] text-[var(--studio-text-muted)]"
            }`}
          >
            <Clock className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h4 className="text-[12px] font-semibold text-[var(--studio-text)] truncate">
              Bannière Compte à Rebours
            </h4>
            <p className="text-[11px] text-[var(--studio-text-muted)] truncate">
              {showCountdown ? "Visible en haut de cette section" : "Masquée sur cette section"}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-pressed={showCountdown}
          onClick={() => onSettingsChange("showCountdown", !showCountdown)}
          className={`min-h-[34px] px-3 rounded-lg text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
            showCountdown
              ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)]"
              : "bg-[var(--studio-surface-muted)] text-[var(--studio-text)] hover:bg-[var(--studio-hover)]"
          }`}
        >
          {showCountdown ? "Activée" : "Activer"}
        </button>
      </div>

      <CountdownPreviewStylesGrid
        activeStyle={activeStyle}
        onSelectStyle={(styleId) =>
          onSettingsChange({ showCountdown: true, countdownStyle: styleId })
        }
      />

      <div className="pt-3 border-t border-[var(--studio-border)] space-y-2.5">
        <span className="text-[11px] font-semibold text-[var(--studio-text)] flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
          <span>Échéance &amp; Textes de l&apos;offre</span>
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {QUICK_DURATIONS.map((dur) => (
            <button
              key={dur.label}
              type="button"
              onClick={() => applyQuickDuration(dur.hours)}
              className="min-h-[34px] rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-hover)] text-[10.5px] font-medium text-[var(--studio-text)] transition-colors cursor-pointer"
            >
              {dur.label}
            </button>
          ))}
        </div>
        <label className={labelClass}>
          <span>Date et heure de fin exacte</span>
          <input
            type="datetime-local"
            value={toDatetimeLocalValue(endDateIso)}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) { onSettingsChange("countdownEndDate", undefined); return; }
              const parsed = new Date(val);
              if (!Number.isNaN(parsed.getTime())) {
                onSettingsChange("countdownEndDate", parsed.toISOString());
              }
            }}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          <span>Titre de l&apos;offre</span>
          <input
            type="text"
            value={
              typeof settings.countdownLabel === "string"
                ? settings.countdownLabel
                : "OFFRE PRIVILÈGE À DURÉE LIMITÉE"
            }
            onChange={(e) => onSettingsChange("countdownLabel", e.target.value)}
            placeholder="Ex: VENTE PRIVÉE EXCLUSIVE"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          <span>Sous-titre descriptif</span>
          <input
            type="text"
            value={
              typeof settings.countdownSubtitle === "string"
                ? settings.countdownSubtitle
                : "Profitez des tarifs préférentiels avant la fin du compte à rebours"
            }
            onChange={(e) => onSettingsChange("countdownSubtitle", e.target.value)}
            placeholder="Ex: Quantités limitées sur cette sélection"
            className={inputClass}
          />
        </label>
      </div>

      <div className="pt-3 border-t border-[var(--studio-border)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--studio-text)] flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
            <span>Couleurs &amp; Jauge de stock</span>
          </span>
          {hasCustomColor && (
            <button
              type="button"
              onClick={() =>
                onSettingsChange({
                  countdownBgColor: undefined,
                  countdownAccentColor: undefined,
                  countdownTextColor: undefined,
                })
              }
              className="text-[10.5px] font-medium text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Réinitialiser
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label className="p-2 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-border)] space-y-1 cursor-pointer">
            <span className="text-[10.5px] font-medium text-[var(--studio-text-secondary)] block">Fond</span>
            <input
              type="color"
              aria-label="Couleur de fond du compte à rebours"
              value={(settings.countdownBgColor as string) || DEFAULT_MODERN_THEME.primaryColor}
              onChange={(e) => onSettingsChange("countdownBgColor", e.target.value)}
              className="h-8 w-full rounded cursor-pointer bg-transparent"
            />
          </label>
          <label className="p-2 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-border)] space-y-1 cursor-pointer">
            <span className="text-[10.5px] font-medium text-[var(--studio-text-secondary)] block">Accent</span>
            <input
              type="color"
              aria-label="Couleur d'accent du compte à rebours"
              value={(settings.countdownAccentColor as string) || DEFAULT_MODERN_THEME.accentColor}
              onChange={(e) => onSettingsChange("countdownAccentColor", e.target.value)}
              className="h-8 w-full rounded cursor-pointer bg-transparent"
            />
          </label>
          <label className="p-2 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-border)] space-y-1 cursor-pointer">
            <span className="text-[10.5px] font-medium text-[var(--studio-text-secondary)] block">Texte</span>
            <input
              type="color"
              aria-label="Couleur du texte du compte à rebours"
              data-testid="countdown-text-color-input"
              value={(settings.countdownTextColor as string) || "#FFFFFF"}
              onChange={(e) => onSettingsChange("countdownTextColor", e.target.value)}
              className="h-8 w-full rounded cursor-pointer bg-transparent"
            />
          </label>
        </div>
        <div className="pt-2 border-t border-[var(--studio-border)] flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-[var(--studio-text)]">Jauge de stock réel</span>
          <button
            type="button"
            aria-pressed={showStockProgress}
            onClick={() => onSettingsChange("showStockProgress", !showStockProgress)}
            className={`min-h-[34px] px-3 rounded-lg text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
              showStockProgress ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)]" : "bg-[var(--studio-surface-muted)] text-[var(--studio-text-secondary)]"
            }`}
          >
            {showStockProgress ? "Activée" : "Désactivée"}
          </button>
        </div>
      </div>
    </div>
  );
};
