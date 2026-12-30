import React from "react";
import type {
  KineticMarqueeSeparator,
  KineticMarqueeSpeed,
  KineticMarqueeTextStyle,
} from "../../../../../../types/studio.types";
import { KINETIC_MARQUEE_PRESETS } from "./marqueePresetsData";

interface KineticMarqueeContentEditorProps {
  settings: Record<string, unknown>;
  onSettingsChange: (
    fieldOrPatch: string | Record<string, unknown>,
    value?: unknown
  ) => void;
  inputClass: string;
  labelClass: string;
}

export const KineticMarqueeContentEditor: React.FC<
  KineticMarqueeContentEditorProps
> = ({ settings, onSettingsChange, inputClass, labelClass }) => {
  const textFr =
    typeof settings.textFr === "string"
      ? settings.textFr
      : "COLLECTION STUDIO • DESIGN ARCHITECTURAL • LIVRAISON 69 WILAYAS";
  const textAr =
    typeof settings.textAr === "string"
      ? settings.textAr
      : "مجموعة الاستوديو • تصميم عصري • توصيل لجميع الولايات";
  const showBilingual = settings.showBilingual !== false;
  const speed = (settings.speed as KineticMarqueeSpeed) || "normal";
  const textStyle = (settings.textStyle as KineticMarqueeTextStyle) || "alternating";
  const separator = (settings.separator as KineticMarqueeSeparator) || "star";
  const direction = (settings.direction as "ltr" | "rtl") || "ltr";
  const tiltDeg = (settings.tiltDeg as -2 | 0 | 2) ?? 0;

  return (
    <div className="space-y-3.5 select-none">
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold text-[var(--studio-text)] block">
          Modèles rapides (1 clic)
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {KINETIC_MARQUEE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                onSettingsChange({
                  textFr: preset.textFr,
                  textAr: preset.textAr,
                  textStyle: preset.textStyle,
                  separator: preset.separator,
                  showBilingual: true,
                })
              }
              className="p-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-white)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)] text-start transition-colors cursor-pointer"
            >
              <span className="block text-[11px] font-semibold text-[var(--studio-text)]">
                {preset.label}
              </span>
              <span className="block text-[10px] text-[var(--studio-muted)] truncate mt-0.5">
                {preset.textFr}
              </span>
            </button>
          ))}
        </div>
      </div>

      <label className={labelClass}>
        <span>Texte défilant principal (FR)</span>
        <input
          type="text"
          value={textFr}
          onChange={(e) => onSettingsChange("textFr", e.target.value)}
          placeholder="COLLECTION STUDIO • ÉDITION LIMITÉE"
          className={inputClass}
        />
      </label>

      <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] cursor-pointer">
        <span className="text-[11px] font-medium text-[var(--studio-text)]">
          Alterner avec le texte Arabe (RTL)
        </span>
        <input
          type="checkbox"
          checked={showBilingual}
          onChange={(e) => onSettingsChange("showBilingual", e.target.checked)}
          className="accent-[var(--studio-primary)] w-4 h-4 cursor-pointer"
        />
      </label>

      {showBilingual && (
        <label className={labelClass}>
          <span>النص العربي المتحرك (AR)</span>
          <input
            type="text"
            dir="rtl"
            value={textAr}
            onChange={(e) => onSettingsChange("textAr", e.target.value)}
            placeholder="مجموعة الاستوديو • تصميم عصري"
            className={inputClass}
          />
        </label>
      )}

      <div className="space-y-1 pt-2 border-t border-[var(--studio-border)]">
        <span className="text-[11px] font-medium text-[var(--studio-text)] block">
          Style typographique
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "solid", label: "Plein" },
            { id: "hollow-stroke", label: "Contour Hollow" },
            { id: "alternating", label: "Alterné Luxe" },
          ].map((item) => {
            const active = textStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSettingsChange("textStyle", item.id)}
                className={`min-h-[34px] px-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]"
                    : "border-[var(--studio-border)] bg-[var(--studio-white)] text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-text)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1">
        <span className="text-[11px] font-medium text-[var(--studio-text)] block">
          Ornement séparateur
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {[
            { id: "star", label: "✦ Étoile" },
            { id: "diamond", label: "◆ Losange" },
            { id: "crescent", label: "☾ Croissant" },
            { id: "dot", label: "• Point" },
          ].map((sep) => {
            const active = separator === sep.id;
            return (
              <button
                key={sep.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSettingsChange("separator", sep.id)}
                className={`min-h-[34px] px-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  active
                    ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] text-[var(--studio-text)] font-semibold"
                    : "border-[var(--studio-border)] bg-[var(--studio-white)] text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-text)]"
                }`}
              >
                {sep.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-[var(--studio-text)] block">Vitesse</span>
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: "slow", label: "Douce" },
              { id: "normal", label: "Fluide" },
              { id: "fast", label: "Vive" },
            ].map((sp) => {
              const active = speed === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSettingsChange("speed", sp.id)}
                  className={`min-h-[30px] rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                    active
                      ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]"
                      : "border-[var(--studio-border)] bg-[var(--studio-white)] text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)]"
                  }`}
                >
                  {sp.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-medium text-[var(--studio-text)] block">Inclinaison</span>
          <div className="grid grid-cols-3 gap-1">
            {([-2, 0, 2] as const).map((deg) => {
              const active = tiltDeg === deg;
              return (
                <button
                  key={deg}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSettingsChange("tiltDeg", deg)}
                  className={`min-h-[30px] rounded border text-[10px] font-medium cursor-pointer tabular-nums transition-colors ${
                    active
                      ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]"
                      : "border-[var(--studio-border)] bg-[var(--studio-white)] text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)]"
                  }`}
                >
                  {deg === 0 ? "0°" : `${deg > 0 ? "+" : ""}${deg}°`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {(["ltr", "rtl"] as const).map((dir) => {
          const active = direction === dir;
          return (
            <button
              key={dir}
              type="button"
              aria-pressed={active}
              onClick={() => onSettingsChange("direction", dir)}
              className={`min-h-[32px] rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                active
                  ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] text-[var(--studio-text)] font-semibold"
                  : "border-[var(--studio-border)] bg-[var(--studio-white)] text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)]"
              }`}
            >
              {dir === "ltr" ? "← Défilement gauche" : "Défilement droite →"}
            </button>
          );
        })}
      </div>
    </div>
  );
};
