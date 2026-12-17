import React from "react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { buildThemeColorSwatches } from "../adapters/theme.adapter";

export interface ThemeColorFieldProps {
  label?: string;
  value?: string;
  onChange: (nextColor: string) => void;
}

export const ThemeColorField: React.FC<ThemeColorFieldProps> = ({
  label = "Couleur",
  value = "",
  onChange,
}) => {
  const { theme } = usePuckStoreRuntime();
  const swatches = buildThemeColorSwatches(theme);
  const safeHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())
    ? value.trim()
    : "#0F172A";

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
          const isSelected = value.toLowerCase() === swatch.value.toLowerCase();
          return (
            <button
              key={swatch.id}
              type="button"
              title={`${swatch.label} (${swatch.value})`}
              onClick={() => onChange(swatch.value)}
              className={`w-6 h-6 rounded-md border cursor-pointer transition-transform ${
                isSelected
                  ? "border-slate-900 ring-2 ring-[#005BD3] scale-105"
                  : "border-slate-300 hover:scale-105"
              }`}
              style={{ backgroundColor: swatch.value }}
              aria-label={`Couleur ${swatch.label}`}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-slate-200 cursor-pointer bg-white p-0.5 shrink-0"
          aria-label={`${label} sélecteur`}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Hériter du thème ou #0F172A"
          className="flex-1 h-8 px-2.5 rounded-md border border-slate-200 bg-white text-[11.5px] font-mono text-slate-800 focus:border-slate-900 focus:outline-none"
        />
      </div>
    </div>
  );
};
