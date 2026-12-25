import React from "react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { buildThemeColorSwatches } from "../adapters/theme.adapter";

export interface ThemeColorFieldProps {
  label?: string;
  value?: string;
  onChange: (nextColor: string) => void;
}

const TOKEN_LABELS: Record<string, string> = {
  "--store-canvas": "Fond vitrine (Thème)",
  "--store-surface": "Surface (Thème)",
  "--store-primary": "Principale (Thème)",
  "--store-secondary": "Secondaire (Thème)",
  "--store-accent": "Accent (Thème)",
  "--store-text": "Texte (Thème)",
  "--store-muted-text": "Texte discret (Thème)",
  "--store-border": "Bordure (Thème)",
  "--store-btn-bg": "Fond bouton (Thème)",
  "--store-btn-text": "Texte bouton (Thème)",
  "--store-badge-bg": "Fond badge (Thème)",
  "--store-badge-text": "Texte badge (Thème)",
  "--store-price": "Prix (Thème)",
  "--store-scheme-light-bg": "Fond clair (Thème)",
  "--store-scheme-light-ink": "Encre claire (Thème)",
  "--store-scheme-light-muted": "Texte discret clair (Thème)",
  "--store-scheme-light-accent": "Accent clair (Thème)",
  "--store-scheme-light-accent-text": "Texte accent clair (Thème)",
  "--store-scheme-sand-bg": "Fond sable (Thème)",
  "--store-scheme-sand-ink": "Encre sable (Thème)",
  "--store-scheme-sand-muted": "Texte discret sable (Thème)",
  "--store-scheme-sand-accent": "Accent sable (Thème)",
  "--store-scheme-sand-accent-text": "Texte accent sable (Thème)",
  "--store-scheme-dark-bg": "Fond sombre (Thème)",
  "--store-scheme-dark-ink": "Encre sombre (Thème)",
  "--store-scheme-dark-muted": "Texte discret sombre (Thème)",
  "--store-scheme-dark-accent": "Accent sombre (Thème)",
  "--store-scheme-dark-accent-text": "Texte accent sombre (Thème)",
};

const SWATCH_TO_TOKEN: Record<string, string> = {
  primary: "--store-primary",
  secondary: "--store-secondary",
  accent: "--store-accent",
  canvas: "--store-canvas",
  surface: "--store-surface",
  text: "--store-text",
  muted: "--store-muted-text",
  border: "--store-border",
};

function expandShortHex(hex: string): string {
  const clean = hex.trim();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return clean;
}

function buildSemanticSwatchValue(swatchId: string, fallbackHex: string): string {
  const token = SWATCH_TO_TOKEN[swatchId];
  const normalizedHex = expandShortHex(fallbackHex);
  if (token && /^#[0-9a-fA-F]{6}$/.test(normalizedHex)) {
    return `var(${token}, ${normalizedHex})`;
  }
  return normalizedHex;
}

function parseColorDisplayInfo(
  rawValue: string,
  swatches: ReturnType<typeof buildThemeColorSwatches>
): { pickerHex: string; tokenName: string | null; tokenLabel: string | null } {
  const trimmed = rawValue.trim();
  const varMatch = trimmed.match(/^var\(\s*(--store-[a-z0-9-]+)/i);
  const tokenName = varMatch ? varMatch[1].toLowerCase() : null;
  const tokenLabel = tokenName ? TOKEN_LABELS[tokenName] || `Token ${tokenName}` : null;

  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return { pickerHex: expandShortHex(trimmed), tokenName: null, tokenLabel: null };
  }

  if (tokenName) {
    const matchedSwatch = swatches.find((sw) => SWATCH_TO_TOKEN[sw.id] === tokenName);
    if (matchedSwatch && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(matchedSwatch.value.trim())) {
      return { pickerHex: expandShortHex(matchedSwatch.value), tokenName, tokenLabel };
    }
    const fallbackMatch = trimmed.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
    if (fallbackMatch) {
      return { pickerHex: expandShortHex(fallbackMatch[0]), tokenName, tokenLabel };
    }
  }

  return { pickerHex: "#0F172A", tokenName, tokenLabel };
}

export const ThemeColorField: React.FC<ThemeColorFieldProps> = ({
  label = "Couleur",
  value = "",
  onChange,
}) => {
  const { theme } = usePuckStoreRuntime();
  const swatches = buildThemeColorSwatches(theme);
  const { pickerHex, tokenName, tokenLabel } = parseColorDisplayInfo(value, swatches);

  return (
    <div className="space-y-2 text-start">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-slate-700">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Thème auto
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {swatches.map((swatch) => {
          const swatchToken = SWATCH_TO_TOKEN[swatch.id];
          const isSelected = tokenName
            ? tokenName === swatchToken
            : value.trim().toLowerCase() === swatch.value.toLowerCase();
          return (
            <button
              key={swatch.id}
              type="button"
              data-testid={`theme-swatch-${swatch.id}`}
              title={`${swatch.label} (${swatchToken || swatch.value})`}
              onClick={() => onChange(buildSemanticSwatchValue(swatch.id, swatch.value))}
              className={`w-6 h-6 rounded-md border cursor-pointer transition-transform ${
                isSelected
                  ? "border-slate-900 ring-2 ring-[#005BD3] scale-105"
                  : "border-slate-300 hover:scale-105"
              }`}
              style={{ backgroundColor: swatch.value }}
              aria-label={`Couleur ${swatch.label}`}
              aria-pressed={isSelected}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="color"
          value={pickerHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-slate-200 cursor-pointer bg-white p-0.5 shrink-0"
          aria-label={`${label} sélecteur`}
        />
        {tokenLabel ? (
          <div
            data-testid="theme-color-token-label"
            className="flex-1 h-8 px-2.5 rounded-md border border-slate-200 bg-slate-50 text-[11.5px] font-medium text-slate-700 flex items-center justify-between gap-2 min-w-0"
          >
            <span className="truncate">{tokenLabel}</span>
            <button
              type="button"
              onClick={() => onChange(pickerHex)}
              className="text-[10.5px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer shrink-0 whitespace-nowrap"
            >
              Fixer
            </button>
          </div>
        ) : (
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Hériter du thème ou #0F172A"
            className="flex-1 h-8 px-2.5 rounded-md border border-slate-200 bg-white text-[11.5px] font-mono text-slate-800 focus:border-slate-900 focus:outline-none"
          />
        )}
      </div>
    </div>
  );
};
