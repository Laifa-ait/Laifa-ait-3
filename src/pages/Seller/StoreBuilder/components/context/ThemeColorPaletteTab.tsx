import React from "react";
import { Check, CheckCircle2, Lock, AlertTriangle, Wand2 } from "lucide-react";
import type { CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import {
  auditThemeContrastPairs,
  buildAutoFixedThemeColors,
} from "../../../../../components/Store/sections/themeColorUtils";
import {
  LOCKED_THEME_PRESETS,
  type ThemeColorSchemeId,
  resolveActiveLockedThemePreset,
} from "../../constants/lockedThemePresets";

interface ThemeColorPaletteTabProps {
  theme: CustomPageTheme;
  onUpdateTheme: (patch: Partial<CustomPageTheme>) => void;
  onErrorChange: (err: string | null) => void;
}

const SCHEME_LABELS: Array<{ id: ThemeColorSchemeId; label: string }> = [
  { id: "light", label: "Clair" },
  { id: "sand", label: "Sable" },
  { id: "dark", label: "Sombre" },
];

export const ThemeColorPaletteTab: React.FC<ThemeColorPaletteTabProps> = ({
  theme,
  onUpdateTheme,
  onErrorChange,
}) => {
  const activePreset = resolveActiveLockedThemePreset(theme);
  const contrastPairs = auditThemeContrastPairs(theme);
  const failingPairs = contrastPairs.filter((p) => !p.passes);

  const applyLockedPreset = (presetId: string) => {
    const preset = LOCKED_THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onErrorChange(null);
    onUpdateTheme({ ...preset.theme });
  };

  return (
    <div className="space-y-4" data-testid="theme-color-palette-tab">
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-900">
          <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <span>Direction artistique verrouillée (60 / 30 / 10)</span>
        </div>
        <p className="text-[11px] text-slate-600 leading-snug">
          Pour garantir un rendu éditorial homogène et un contraste AA/AAA, choisissez l&apos;un des 4 thèmes officiels. Les polices et l&apos;accent unique s&apos;appliquent automatiquement.
        </p>
      </div>

      <div className="space-y-2" data-testid="locked-theme-presets-grid">
        {LOCKED_THEME_PRESETS.map((preset) => {
          const isActive = activePreset.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`locked-theme-preset-${preset.id}`}
              aria-pressed={isActive}
              onClick={() => applyLockedPreset(preset.id)}
              className={`w-full p-3 rounded-xl border text-start transition-colors cursor-pointer space-y-2.5 ${
                isActive
                  ? "border-slate-900 bg-white ring-1 ring-slate-900/15"
                  : "border-slate-200 bg-white hover:border-slate-400"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5">
                    <span style={{ fontFamily: preset.theme.headingFontFamily }}>{preset.nameFr}</span>
                    {isActive && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-900">
                        <Check className="w-3 h-3" /> Actif
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{preset.taglineFr}</p>
                </div>
                <div className="flex h-6 w-16 shrink-0 rounded-md overflow-hidden border border-black/10" aria-hidden="true">
                  <span className="h-full" style={{ width: "60%", backgroundColor: preset.bg60 }} title="60% Fond" />
                  <span className="h-full" style={{ width: "30%", backgroundColor: preset.surface30 }} title="30% Surface" />
                  <span className="h-full" style={{ width: "10%", backgroundColor: preset.accent10 }} title="10% Accent" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[10.5px] text-slate-600">
                <span className="truncate">
                  {preset.headingFontLabel} / {preset.bodyFontLabel}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                  {preset.arabicFontLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <span className="block text-[11px] font-semibold text-slate-900">
          Schémas dérivés de « {activePreset.nameFr} »
        </span>
        <div className="grid grid-cols-3 gap-2">
          {SCHEME_LABELS.map((item) => {
            const tokens = activePreset.schemes[item.id];
            return (
              <div
                key={item.id}
                data-testid={`theme-scheme-preview-${item.id}`}
                style={{
                  backgroundColor: tokens.bg,
                  color: tokens.ink,
                  borderColor: tokens.border,
                }}
                className="rounded-lg border p-2.5 text-center space-y-1"
              >
                <span className="block text-[11px] font-semibold">{item.label}</span>
                <span
                  className="inline-block w-4 h-1 rounded-full"
                  style={{ backgroundColor: tokens.accent }}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div
        data-testid="theme-contrast-checker"
        className={`rounded-xl border p-3 space-y-2 ${
          failingPairs.length > 0 ? "border-amber-300 bg-amber-50/80" : "border-emerald-200 bg-emerald-50/60"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {failingPairs.length > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
            <span className="text-[11px] font-semibold text-slate-900">
              {failingPairs.length > 0
                ? `${failingPairs.length} contraste${failingPairs.length > 1 ? "s" : ""} faible${failingPairs.length > 1 ? "s" : ""}`
                : "Contraste AA/AAA vérifié (4/4)"}
            </span>
          </div>
          {failingPairs.length > 0 && (
            <button
              type="button"
              data-testid="auto-fix-contrast-btn"
              onClick={() => onUpdateTheme(buildAutoFixedThemeColors(theme))}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-slate-900 text-white text-[10px] font-semibold cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span>Corriger</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {contrastPairs.map((pair) => (
            <div
              key={pair.id}
              data-testid={`contrast-pair-${pair.id}`}
              className="flex items-center justify-between gap-1.5 rounded-md border border-black/10 bg-white px-2 py-1 text-[10px]"
            >
              <span className="font-medium text-slate-700 truncate">{pair.label}</span>
              <span className={`font-mono font-semibold shrink-0 ${pair.passes ? "text-emerald-700" : "text-rose-600"}`}>
                {pair.ratio}:1
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
