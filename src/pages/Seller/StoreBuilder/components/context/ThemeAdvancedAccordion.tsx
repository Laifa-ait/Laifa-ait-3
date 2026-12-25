import React from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, SlidersHorizontal, Wand2 } from "lucide-react";
import type { CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import {
  auditThemeContrastPairs,
  buildAutoFixedThemeColors,
} from "../../../../../components/Store/sections/themeColorUtils";
import { UNIFIED_THEME_PRESETS } from "../../constants/unifiedThemePresets";

interface ThemeAdvancedAccordionProps {
  theme: CustomPageTheme;
  onUpdateTheme: (patch: Partial<CustomPageTheme>) => void;
  onErrorChange: (err: string | null) => void;
}

const ADVANCED_FONT_OPTIONS = [
  { value: "'Instrument Serif', serif", label: "Instrument Serif (Éditorial)" },
  { value: "'Cormorant Garamond', serif", label: "Cormorant Garamond (Luxe)" },
  { value: "'DM Serif Display', serif", label: "DM Serif Display (Studio)" },
  { value: "'Playfair Display', serif", label: "Playfair Display (Galerie)" },
  { value: "'Manrope', sans-serif", label: "Manrope (Moderne)" },
  { value: "'Montserrat', sans-serif", label: "Montserrat (Structuré)" },
  { value: "'DM Sans', sans-serif", label: "DM Sans (Minimal)" },
  { value: "'Plus Jakarta Sans', sans-serif", label: "Plus Jakarta Sans (Digital)" },
  { value: "'Inter', sans-serif", label: "Inter (Conversion)" },
  { value: "'IBM Plex Sans Arabic', sans-serif", label: "IBM Plex Sans Arabic (Arabe)" },
  { value: "'Cairo', sans-serif", label: "Cairo (Arabe / FR)" },
  { value: "'Tajawal', sans-serif", label: "Tajawal (Arabe moderne)" },
];

const CURATED_DUOS = UNIFIED_THEME_PRESETS.slice(0, 6).map((p) => ({
  id: p.id,
  label: p.nameFr,
  subtitle: `${p.headingFontLabel} + ${p.bodyFontLabel}`,
  heading: p.theme.headingFontFamily || "",
  body: p.theme.bodyFontFamily || "",
}));

export const ThemeAdvancedAccordion: React.FC<ThemeAdvancedAccordionProps> = ({
  theme,
  onUpdateTheme,
  onErrorChange,
}) => {
  const contrastPairs = auditThemeContrastPairs(theme);
  const failingPairs = contrastPairs.filter((p) => !p.passes);
  const headingFont = theme.headingFontFamily || theme.fontFamily || "'Instrument Serif', serif";
  const bodyFont = theme.bodyFontFamily || theme.fontFamily || "'Manrope', sans-serif";
  const buttonStyle = theme.buttonStyle === "outline" ? "outline" : "solid";
  const cardShadow = theme.cardShadow === "floating" ? "floating" : theme.cardShadow === "sm" ? "sm" : "none";

  const handleColorChange = (field: keyof CustomPageTheme, val: string) => {
    onErrorChange(null);
    onUpdateTheme({ [field]: val });
  };

  return (
    <details
      data-testid="theme-advanced-accordion"
      className="group rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <summary className="px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer list-none hover:bg-slate-50 transition-colors">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-slate-900">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <span>Personnalisation avancée</span>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[10.5px] font-medium tabular-nums ${failingPairs.length > 0 ? "text-amber-700" : "text-emerald-700"}`}>
            {failingPairs.length > 0 ? `${failingPairs.length} alerte(s) AA` : "AA/AAA"}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 transition-transform group-open:rotate-180" />
        </div>
      </summary>

      <div className="p-3.5 pt-2 space-y-4 border-t border-slate-100">
        <div
          data-testid="theme-contrast-checker"
          className={`rounded-lg border p-3 space-y-2 ${
            failingPairs.length > 0 ? "border-amber-300 bg-amber-50/80" : "border-emerald-200 bg-emerald-50/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {failingPairs.length > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
              <span className="text-[11px] font-semibold text-slate-900 truncate">
                {failingPairs.length > 0
                  ? `${failingPairs.length} contraste(s) insuffisant(s)`
                  : "Contraste WCAG AA/AAA vérifié"}
              </span>
            </div>
            {failingPairs.length > 0 && (
              <button
                type="button"
                data-testid="auto-fix-contrast-btn"
                onClick={() => onUpdateTheme(buildAutoFixedThemeColors(theme))}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-slate-900 text-white text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-3 h-3" />
                <span>Corriger automatiquement</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {contrastPairs.map((pair) => (
              <div
                key={pair.id}
                data-testid={`contrast-pair-${pair.id}`}
                className="flex items-center justify-between gap-1.5 rounded border border-black/10 bg-white px-2 py-1 text-[10px]"
              >
                <span className="font-medium text-slate-700 truncate">{pair.label}</span>
                <span className={`font-semibold tabular-nums shrink-0 ${pair.passes ? "text-emerald-700" : "text-rose-600"}`}>
                  {pair.ratio}:1
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-[11px] font-semibold text-slate-800">Duos typographiques (2 Latin + 1 Arabe)</span>
          <div className="grid grid-cols-2 gap-1.5">
            {CURATED_DUOS.map((duo) => {
              const active = headingFont === duo.heading && bodyFont === duo.body;
              return (
                <button
                  key={duo.id}
                  type="button"
                  onClick={() => onUpdateTheme({ headingFontFamily: duo.heading, bodyFontFamily: duo.body, fontFamily: duo.body })}
                  className={`p-2 rounded-lg border text-start cursor-pointer transition-colors ${
                    active ? "border-slate-900 bg-slate-50" : "border-slate-200 bg-white hover:border-slate-400"
                  }`}
                >
                  <span className="block text-[11px] font-semibold text-slate-900 truncate">{duo.label}</span>
                  <span className="block text-[10px] text-slate-500 truncate">{duo.subtitle}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="space-y-1 text-[10.5px] font-medium text-slate-700">
              <span>Police titres</span>
              <select
                value={headingFont}
                onChange={(e) => onUpdateTheme({ headingFontFamily: e.target.value })}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px] text-slate-900"
              >
                {ADVANCED_FONT_OPTIONS.map((opt) => (
                  <option key={`ah-${opt.value}`} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[10.5px] font-medium text-slate-700">
              <span>Police corps</span>
              <select
                value={bodyFont}
                onChange={(e) => onUpdateTheme({ bodyFontFamily: e.target.value, fontFamily: e.target.value })}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px] text-slate-900"
              >
                {ADVANCED_FONT_OPTIONS.map((opt) => (
                  <option key={`ab-${opt.value}`} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <span className="block text-[11px] font-semibold text-slate-800">Palette 60 / 30 / 10 personnalisée</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: "canvasColor", label: "Fond (60%)", fallback: "#FAF9F6" },
                { key: "surfaceColor", label: "Surface (30%)", fallback: "#FFFFFF" },
                { key: "textColor", label: "Texte", fallback: "#141414" },
                { key: "accentColor", label: "Accent (10%)", fallback: "#8C6D46" },
                { key: "buttonColor", label: "Bouton CTA", fallback: "#141414" },
                { key: "buttonTextColor", label: "Texte CTA", fallback: "#FFFFFF" },
              ] as const
            ).map((row) => (
              <label key={row.key} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2 py-1.5 text-[10.5px] text-slate-700">
                <span className="truncate">{row.label}</span>
                <input
                  type="color"
                  value={/^#([0-9a-fA-F]{6})$/.test(String(theme[row.key] || "")) ? String(theme[row.key]) : row.fallback}
                  onChange={(e) => handleColorChange(row.key, e.target.value)}
                  className="w-6 h-6 rounded border border-slate-200 cursor-pointer bg-white p-0.5 shrink-0"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <span className="block text-[10.5px] font-medium text-slate-700">Boutons</span>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-100">
              {([{ id: "solid", label: "Plein" }, { id: "outline", label: "Contour" }] as const).map((b) => (
                <button
                  key={b.id} type="button" onClick={() => onUpdateTheme({ buttonStyle: b.id })}
                  className={`py-1 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${buttonStyle === b.id ? "bg-white text-slate-900 shadow-2xs font-semibold" : "text-slate-600"}`}
                >{b.label}</button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="block text-[10.5px] font-medium text-slate-700">Élévation cartes</span>
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100">
              {([{ id: "none", label: "Plate" }, { id: "sm", label: "Douce" }, { id: "floating", label: "Haute" }] as const).map((sh) => (
                <button
                  key={sh.id} type="button" onClick={() => onUpdateTheme({ cardShadow: sh.id })}
                  className={`py-1 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${cardShadow === sh.id ? "bg-white text-slate-900 shadow-2xs font-semibold" : "text-slate-600"}`}
                >{sh.label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </details>
  );
};
