import React, { useState } from "react";
import { AlertTriangle, Check, Layers } from "lucide-react";
import type { CustomPageSection, CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import {
  DENSITY_OPTIONS,
  DENSITY_TO_SPACING_PX,
  RADIUS_SCALE_OPTIONS,
  UNIFIED_THEME_PRESETS,
  resolveDensityFromTheme,
  resolveUnifiedThemePreset,
  type UnifiedThemePreset,
} from "../../constants/unifiedThemePresets";
import { applyAutoSectionRhythm } from "../../utils/sectionRhythmHelper";
import { countSectionsWithColorOverrides } from "./themeInspectorDefaults";
import { ThemeAdvancedAccordion } from "./ThemeAdvancedAccordion";
import { ThemeMaterialsAccordion } from "./ThemeMaterialsAccordion";

interface ThemeStyleUnifiedTabProps {
  theme: CustomPageTheme;
  sections: CustomPageSection[];
  onUpdateTheme: (patch: Partial<CustomPageTheme>) => void;
  onApplyThemeOnly: (newTheme: CustomPageTheme) => void;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  onErrorChange: (err: string | null) => void;
}

export const ThemeStyleUnifiedTab: React.FC<ThemeStyleUnifiedTabProps> = ({
  theme,
  sections,
  onUpdateTheme,
  onApplyThemeOnly,
  onReplaceSections,
  onErrorChange,
}) => {
  const [confirmRhythm, setConfirmRhythm] = useState(false);
  const activePreset = resolveUnifiedThemePreset(theme);
  const activeDensity = resolveDensityFromTheme(theme);
  const currentRadius = typeof theme.borderRadiusPx === "number" ? theme.borderRadiusPx : 6;
  const overrideCount = countSectionsWithColorOverrides(sections);

  const handleSelectDirection = (preset: UnifiedThemePreset) => {
    onErrorChange(null);
    const nextTheme: CustomPageTheme = { ...theme, ...preset.theme, presetId: preset.id };
    onApplyThemeOnly(nextTheme);
  };

  const executeAutoRhythm = () => {
    if (!onReplaceSections) return;
    setConfirmRhythm(false);
    onReplaceSections(applyAutoSectionRhythm(sections, theme));
  };

  const handleRequestAutoRhythm = () => {
    if (!onReplaceSections || sections.length === 0) return;
    if (overrideCount > 0) {
      setConfirmRhythm(true);
      return;
    }
    executeAutoRhythm();
  };

  return (
    <div className="space-y-4 select-none" data-testid="theme-style-unified-tab">
      <div className="space-y-1">
        <span className="text-[12px] font-semibold text-[var(--studio-text)]">Direction artistique officielle</span>
        <p className="text-[11px] text-[var(--studio-muted)] leading-snug">
          Palette 60/30/10, duo typographique Latin/Arabe et contraste WCAG AA garantis. Vos textes et produits sont conservés.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2" data-testid="unified-theme-presets-grid">
        {UNIFIED_THEME_PRESETS.map((preset) => {
          const isActive = activePreset.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`unified-theme-preset-${preset.id}`}
              aria-pressed={isActive}
              onClick={() => handleSelectDirection(preset)}
              className={`w-full rounded-xl border p-2.5 text-start transition-colors cursor-pointer space-y-2 ${
                isActive
                  ? "border-[var(--studio-primary)] bg-[var(--studio-white)] ring-1 ring-[var(--studio-primary)]/20"
                  : "border-[var(--studio-border)] bg-[var(--studio-white)] hover:border-[var(--studio-border-strong)]"
              }`}
            >
              <div
                className="rounded-lg border p-2.5 flex items-center justify-between gap-2"
                style={{ backgroundColor: preset.bg60, borderColor: preset.border }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-[14px] font-semibold leading-tight truncate"
                      style={{ color: preset.ink, fontFamily: preset.theme.headingFontFamily }}
                    >
                      {preset.nameFr}
                    </span>
                    {isActive && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: preset.ink }} />}
                  </div>
                  <span className="block text-[10px] truncate mt-0.5" style={{ color: preset.muted }}>
                    {preset.headingFontLabel} · {preset.bodyFontLabel} · {preset.arabicFontLabel}
                  </span>
                </div>

                <div
                  className="shrink-0 px-2 py-1 border flex items-center gap-2"
                  style={{
                    backgroundColor: preset.surface30,
                    borderColor: preset.border,
                    borderRadius: `${Math.min(8, preset.theme.borderRadiusPx ?? 0)}px`,
                  }}
                >
                  <span className="text-[10px] font-semibold tabular-nums" style={{ color: preset.ink }}>
                    14 500 DA
                  </span>
                  <span
                    className="px-1.5 py-0.5 text-[9px] font-semibold"
                    style={{
                      backgroundColor: preset.theme.buttonColor || preset.accent10,
                      color: preset.theme.buttonTextColor || "#FFFFFF",
                      borderRadius: `${Math.min(4, preset.theme.borderRadiusPx ?? 0)}px`,
                    }}
                  >
                    Acheter
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[10.5px] text-[var(--studio-muted)] truncate">{preset.taglineFr}</span>
                <div className="flex h-3.5 w-12 shrink-0 rounded overflow-hidden border border-[var(--studio-border)]" aria-hidden="true">
                  <span className="h-full" style={{ width: "60%", backgroundColor: preset.bg60 }} />
                  <span className="h-full" style={{ width: "30%", backgroundColor: preset.surface30 }} />
                  <span className="h-full" style={{ width: "10%", backgroundColor: preset.accent10 }} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="space-y-3 pt-3 border-t border-[var(--studio-border)]">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--studio-text)]">Densité globale</span>
            <span className="text-[var(--studio-muted)] tabular-nums">{DENSITY_TO_SPACING_PX[activeDensity]} px</span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--studio-surface-subtle)]" data-testid="theme-density-control">
            {DENSITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`theme-density-${opt.id}`}
                aria-pressed={activeDensity === opt.id}
                onClick={() => onUpdateTheme({ spacingYPx: opt.px })}
                className={`min-h-[32px] py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeDensity === opt.id
                    ? "bg-[var(--studio-white)] text-[var(--studio-text)] font-semibold shadow-2xs"
                    : "text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--studio-text)]">Rayon de base</span>
            <span className="text-[var(--studio-muted)] tabular-nums">{currentRadius} px</span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--studio-surface-subtle)]" data-testid="theme-radius-control">
            {RADIUS_SCALE_OPTIONS.map((opt) => {
              const isSelected = currentRadius === opt.px;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`theme-radius-${opt.id}`}
                  aria-pressed={isSelected}
                  onClick={() => onUpdateTheme({ borderRadiusPx: opt.px })}
                  className={`min-h-[32px] py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? "bg-[var(--studio-white)] text-[var(--studio-text)] font-semibold shadow-2xs"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {onReplaceSections && sections.length > 0 && (
        <div className="pt-3 border-t border-[var(--studio-border)] space-y-2">
          {confirmRhythm ? (
            <div
              role="alertdialog"
              aria-label="Confirmation du rythme automatique"
              data-testid="confirm-auto-rhythm-banner"
              className="rounded-xl border border-[var(--studio-amber-ink)]/40 bg-[var(--studio-surface-subtle)] p-3 space-y-2"
            >
              <div className="flex items-start gap-2 text-[11px] font-medium text-[var(--studio-text)]">
                <AlertTriangle className="w-4 h-4 text-[var(--studio-amber-ink)] shrink-0 mt-0.5" />
                <span>Appliquer le rythme Clair / Sable / Sombre sur {sections.length} section(s) ? Les couleurs locales seront harmonisées sans toucher à vos textes ni produits.</span>
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  data-testid="cancel-auto-rhythm-btn"
                  onClick={() => setConfirmRhythm(false)}
                  className="min-h-[30px] px-2.5 rounded-md border border-[var(--studio-border)] bg-[var(--studio-white)] text-[11px] font-medium text-[var(--studio-text)] cursor-pointer hover:bg-[var(--studio-surface-hover)]"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  data-testid="confirm-auto-rhythm-btn"
                  onClick={executeAutoRhythm}
                  className="min-h-[30px] px-2.5 rounded-md bg-[var(--studio-primary)] text-[var(--studio-white)] text-[11px] font-semibold cursor-pointer hover:bg-[var(--studio-primary-hover)]"
                >
                  Confirmer
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="auto-rhythm-sections-btn"
              onClick={handleRequestAutoRhythm}
              className="w-full h-9 px-3 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
              <span>Rythme automatique des sections</span>
            </button>
          )}
        </div>
      )}

      <ThemeMaterialsAccordion theme={theme} onUpdateTheme={onUpdateTheme} />
      <ThemeAdvancedAccordion theme={theme} onUpdateTheme={onUpdateTheme} onErrorChange={onErrorChange} />
    </div>
  );
};
