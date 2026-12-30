import React from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, SlidersHorizontal, Wand2 } from "lucide-react";
import type { CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import {
  auditThemeContrastPairs,
  buildAutoFixedThemeColors,
} from "../../../../../components/Store/sections/themeColorUtils";
import { UNIFIED_THEME_PRESETS } from "../../constants/unifiedThemePresets";
import {
  OFFICIAL_FONT_SELECT_OPTIONS,
  buildFontStackPreservingArabic,
  resolveFontSelectValue,
} from "../../constants/fontStackHelper";

interface ThemeAdvancedAccordionProps {
  theme: CustomPageTheme;
  onUpdateTheme: (patch: Partial<CustomPageTheme>) => void;
  onErrorChange: (err: string | null) => void;
}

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
  const headingSelectValue = resolveFontSelectValue(headingFont, "'Instrument Serif', serif");
  const bodySelectValue = resolveFontSelectValue(bodyFont, "'Manrope', sans-serif");
  const buttonStyle = theme.buttonStyle || "solid";
  const cardShadow = theme.cardShadow === "floating" ? "floating" : theme.cardShadow === "sm" ? "sm" : "none";

  const handleColorChange = (field: keyof CustomPageTheme, val: string) => {
    onErrorChange(null);
    onUpdateTheme({ [field]: val });
  };

  return (
    <details
      data-testid="theme-advanced-accordion"
      className="group rounded-xl border border-[var(--studio-border)] bg-[var(--studio-white)] overflow-hidden"
    >
      <summary className="px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer list-none hover:bg-[var(--studio-surface-hover)] transition-colors">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-[var(--studio-text)]">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
          <span>Personnalisation avancée</span>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[10.5px] font-medium tabular-nums ${failingPairs.length > 0 ? "text-[var(--studio-amber-ink)]" : "text-[var(--studio-green-ink)]"}`}>
            {failingPairs.length > 0 ? `${failingPairs.length} alerte(s) AA` : "AA/AAA"}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-muted)] transition-transform group-open:rotate-180" />
        </div>
      </summary>

      <div className="p-3.5 pt-2 space-y-4 border-t border-[var(--studio-border)]">
        <div
          data-testid="theme-contrast-checker"
          className={`rounded-lg border p-3 space-y-2 bg-[var(--studio-surface-subtle)] ${
            failingPairs.length > 0 ? "border-[var(--studio-amber-ink)]/40" : "border-[var(--studio-green-ink)]/40"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {failingPairs.length > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-amber-ink)] shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-green-ink)] shrink-0" />
              )}
              <span className="text-[11px] font-semibold text-[var(--studio-text)] truncate">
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
                className="inline-flex items-center gap-1 min-h-[26px] px-2 rounded-md bg-[var(--studio-primary)] text-[var(--studio-white)] text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:bg-[var(--studio-primary-hover)]"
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
                className="flex items-center justify-between gap-1.5 rounded border border-[var(--studio-border)] bg-[var(--studio-white)] px-2 py-1 text-[10px]"
              >
                <span className="font-medium text-[var(--studio-text)] truncate">{pair.label}</span>
                <span className={`font-semibold tabular-nums shrink-0 ${pair.passes ? "text-[var(--studio-green-ink)]" : "text-[var(--studio-red-ink)]"}`}>
                  {pair.ratio}:1
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-[11px] font-semibold text-[var(--studio-text)]">Duos typographiques (2 Latin + 1 Arabe)</span>
          <div className="grid grid-cols-2 gap-1.5">
            {CURATED_DUOS.map((duo) => {
              const active = headingFont === duo.heading && bodyFont === duo.body;
              return (
                <button
                  key={duo.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateTheme({ headingFontFamily: duo.heading, bodyFontFamily: duo.body, fontFamily: duo.body })}
                  className={`p-2 rounded-lg border text-start cursor-pointer transition-colors ${
                    active
                      ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)]"
                      : "border-[var(--studio-border)] bg-[var(--studio-white)] hover:border-[var(--studio-border-strong)]"
                  }`}
                >
                  <span className="block text-[11px] font-semibold text-[var(--studio-text)] truncate">{duo.label}</span>
                  <span className="block text-[10px] text-[var(--studio-muted)] truncate">{duo.subtitle}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="space-y-1 text-[10.5px] font-medium text-[var(--studio-text)]">
              <span>Police titres</span>
              <select
                data-testid="advanced-heading-font-select"
                value={headingSelectValue}
                onChange={(e) => onUpdateTheme({ headingFontFamily: buildFontStackPreservingArabic(e.target.value, theme) })}
                className="h-8 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-white)] px-2 text-[11px] text-[var(--studio-text)]"
              >
                {OFFICIAL_FONT_SELECT_OPTIONS.map((opt) => (
                  <option key={`ah-${opt.value}`} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[10.5px] font-medium text-[var(--studio-text)]">
              <span>Police corps</span>
              <select
                data-testid="advanced-body-font-select"
                value={bodySelectValue}
                onChange={(e) => {
                  const nextStack = buildFontStackPreservingArabic(e.target.value, theme);
                  onUpdateTheme({ bodyFontFamily: nextStack, fontFamily: nextStack });
                }}
                className="h-8 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-white)] px-2 text-[11px] text-[var(--studio-text)]"
              >
                {OFFICIAL_FONT_SELECT_OPTIONS.map((opt) => (
                  <option key={`ab-${opt.value}`} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--studio-border)]">
          <span className="block text-[11px] font-semibold text-[var(--studio-text)]">Palette 60 / 30 / 10 personnalisée</span>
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
              <label key={row.key} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-white)] px-2 py-1.5 text-[10.5px] text-[var(--studio-text)]">
                <span className="truncate">{row.label}</span>
                <input
                  type="color"
                  aria-label={row.label}
                  value={/^#([0-9a-fA-F]{6})$/.test(String(theme[row.key] || "")) ? String(theme[row.key]) : row.fallback}
                  onChange={(e) => handleColorChange(row.key, e.target.value)}
                  className="w-6 h-6 rounded border border-[var(--studio-border)] cursor-pointer bg-[var(--studio-white)] p-0.5 shrink-0"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--studio-border)]">
          <div className="space-y-1">
            <span className="block text-[10.5px] font-medium text-[var(--studio-text)]">Boutons</span>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--studio-surface-subtle)]">
              {([{ id: "solid", label: "Plein" }, { id: "outline", label: "Contour" }] as const).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={buttonStyle === b.id}
                  onClick={() => onUpdateTheme({ buttonStyle: b.id })}
                  className={`min-h-[28px] py-1 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${
                    buttonStyle === b.id
                      ? "bg-[var(--studio-white)] text-[var(--studio-text)] shadow-2xs font-semibold"
                      : "text-[var(--studio-muted)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="block text-[10.5px] font-medium text-[var(--studio-text)]">Élévation cartes</span>
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--studio-surface-subtle)]">
              {([{ id: "none", label: "Plate" }, { id: "sm", label: "Douce" }, { id: "floating", label: "Haute" }] as const).map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  aria-pressed={cardShadow === sh.id}
                  onClick={() => onUpdateTheme({ cardShadow: sh.id })}
                  className={`min-h-[28px] py-1 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${
                    cardShadow === sh.id
                      ? "bg-[var(--studio-white)] text-[var(--studio-text)] shadow-2xs font-semibold"
                      : "text-[var(--studio-muted)]"
                  }`}
                >
                  {sh.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </details>
  );
};
