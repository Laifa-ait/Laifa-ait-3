import React from "react";
import { Image as ImageIcon, Sliders } from "lucide-react";
import {
  CustomPageSectionStyles,
  CustomPageTheme,
  HeroImageFilterPreset,
  HeroShadowToken,
} from "../../../../../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../../constants/studioThemeDefaults";
import { HERO_FILTER_PRESET_VALUES } from "../../../../../../components/Store/sections/hero/heroVisualEffectsHelper";

interface SectionMediaAndButtonSubPanelProps {
  activeStep: "all" | 1 | 2 | 3 | 4;
  hasImages: boolean;
  hasButtons: boolean;
  styles: CustomPageSectionStyles;
  theme?: CustomPageTheme;
  syncHeroAndStyles: (
    stylePatch: Partial<CustomPageSectionStyles>,
    heroPatch?: Record<string, unknown>
  ) => void;
}

const FILTER_PRESETS: Array<{ id: HeroImageFilterPreset; label: string }> = [
  { id: "none", label: "Originale" },
  { id: "warm-editorial", label: "Chaude" },
  { id: "vivid-contrast", label: "Contrastée" },
  { id: "bw-art", label: "Noir & Blanc" },
  { id: "soft-matte", label: "Douce" },
  { id: "golden-film", label: "Rétro" },
];

export const SectionMediaAndButtonSubPanel: React.FC<SectionMediaAndButtonSubPanelProps> = ({
  activeStep,
  hasImages,
  hasButtons,
  styles,
  theme,
  syncHeroAndStyles,
}) => {
  const activeTheme = theme || DEFAULT_MODERN_THEME;

  const applyFilterPreset = (presetId: HeroImageFilterPreset) => {
    const spec = HERO_FILTER_PRESET_VALUES[presetId];
    const patch = {
      imageFilterPreset: presetId,
      imageBrightness: spec.brightness,
      imageContrast: spec.contrast,
      imageSaturation: spec.saturation,
      imageSepia: spec.sepia,
      imageBlurPx: spec.blur,
    };
    syncHeroAndStyles(patch, patch);
  };

  return (
    <>
      {(activeStep === "all" || activeStep === 3) && hasImages && (
        <div
          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
          data-testid="section-image-filters-box"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-slate-900 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-slate-600" />
              <span>Retouche des photos</span>
            </span>
            <button
              type="button"
              onClick={() => applyFilterPreset("none")}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
            >
              Rétablir
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {FILTER_PRESETS.map((fp) => (
              <button
                key={fp.id}
                type="button"
                data-testid={`section-filter-preset-${fp.id}`}
                onClick={() => applyFilterPreset(fp.id)}
                className={`h-7 px-1.5 rounded-md text-[11px] font-medium border cursor-pointer ${
                  (styles.imageFilterPreset || "none") === fp.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {fp.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10.5px] font-medium text-[var(--studio-text)] bg-[var(--studio-surface)] p-2 rounded-lg border border-[var(--studio-border)] tabular-nums">
            <label>
              Luminosité ({styles.imageBrightness ?? 100}%)
              <input type="range" min={50} max={150} step={5} value={styles.imageBrightness ?? 100} onChange={(e) => { const v = Number(e.target.value); syncHeroAndStyles({ imageBrightness: v }, { imageBrightness: v }); }} className="w-full accent-[var(--studio-primary)]" />
            </label>
            <label>
              Contraste ({styles.imageContrast ?? 100}%)
              <input type="range" min={50} max={150} step={5} value={styles.imageContrast ?? 100} onChange={(e) => { const v = Number(e.target.value); syncHeroAndStyles({ imageContrast: v }, { imageContrast: v }); }} className="w-full accent-[var(--studio-primary)]" />
            </label>
            <label>
              Couleurs ({styles.imageSaturation ?? 100}%)
              <input type="range" min={0} max={200} step={5} value={styles.imageSaturation ?? 100} onChange={(e) => { const v = Number(e.target.value); syncHeroAndStyles({ imageSaturation: v }, { imageSaturation: v }); }} className="w-full accent-[var(--studio-primary)]" />
            </label>
          </div>
        </div>
      )}

      {(activeStep === "all" || activeStep === 4) && hasButtons && (
        <div
          className="p-2.5 rounded-xl bg-[var(--studio-surface-muted)] border border-[var(--studio-border)] space-y-2"
          data-testid="section-button-controls-box"
        >
          <span className="text-[11.5px] font-semibold text-[var(--studio-text)] flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
            <span>Boutons de la section</span>
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            <select
              aria-label="Style du bouton"
              data-testid="section-button-style-select"
              value={styles.buttonStyle || "solid"}
              onChange={(e) => {
                const v = e.target.value as CustomPageSectionStyles["buttonStyle"];
                const mappedCta = v === "outline" ? "outline" : v === "sharp" ? "sharp" : v === "pill" ? "pill" : "solid";
                const nextRad = v === "pill" ? 999 : v === "sharp" ? 0 : 8;
                const nextBorderW = v === "outline" ? 2 : 0;
                syncHeroAndStyles(
                  { buttonStyle: v, buttonBorderRadiusPx: nextRad, buttonBorderWidthPx: nextBorderW },
                  { ctaStyle: mappedCta, ctaBorderRadiusPx: nextRad, ctaBorderWidthPx: nextBorderW }
                );
              }}
              className="h-9 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 text-[11px] font-medium text-[var(--studio-text)]"
            >
              <option value="solid">Normal</option>
              <option value="pill">Arrondi</option>
              <option value="sharp">Carré</option>
              <option value="outline">Contour</option>
            </select>
            <select
              aria-label="Ombre du bouton"
              data-testid="section-button-shadow-select"
              value={styles.buttonShadow || "none"}
              onChange={(e) => {
                const v = e.target.value as HeroShadowToken;
                syncHeroAndStyles({ buttonShadow: v }, { ctaShadow: v });
              }}
              className="h-9 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 text-[11px] font-medium text-[var(--studio-text)]"
            >
              <option value="none">Sans ombre</option>
              <option value="sm">Ombre légère</option>
              <option value="floating">Flottante</option>
              <option value="glow">Lumineuse</option>
              <option value="brutal">Nette</option>
            </select>
            <label className="col-span-2 sm:col-span-1 h-9 text-[11px] font-medium text-[var(--studio-text)] flex items-center justify-between bg-[var(--studio-surface)] px-2 rounded-lg border border-[var(--studio-border)]">
              <span>Arrondi</span>
              <input
                type="number"
                data-testid="section-button-radius-input"
                min={0}
                max={40}
                value={Math.min(40, Math.max(0, Number.isFinite(styles.buttonBorderRadiusPx) ? (styles.buttonBorderRadiusPx as number) : 12))}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  const v = Number.isFinite(raw) ? Math.min(40, Math.max(0, raw)) : 0;
                  syncHeroAndStyles({ buttonBorderRadiusPx: v }, { ctaBorderRadiusPx: v });
                }}
                className="w-12 text-end font-mono text-[11px] bg-transparent text-[var(--studio-text)] tabular-nums"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <label className="min-h-[34px] text-[11px] font-medium text-[var(--studio-text)] flex items-center justify-between bg-[var(--studio-surface)] px-2 py-1 rounded-lg border border-[var(--studio-border)]">
              <span>Fond</span>
              <input type="color" aria-label="Couleur de fond du bouton" data-testid="section-button-bg-color" value={styles.buttonBgColor || activeTheme.buttonColor} onChange={(e) => syncHeroAndStyles({ buttonBgColor: e.target.value }, { ctaBgColor: e.target.value })} className="w-5 h-5 rounded cursor-pointer bg-transparent" />
            </label>
            <label className="min-h-[34px] text-[11px] font-medium text-[var(--studio-text)] flex items-center justify-between bg-[var(--studio-surface)] px-2 py-1 rounded-lg border border-[var(--studio-border)]">
              <span>Texte</span>
              <input type="color" aria-label="Couleur du texte du bouton" data-testid="section-button-text-color" value={styles.buttonTextColor || activeTheme.buttonTextColor} onChange={(e) => syncHeroAndStyles({ buttonTextColor: e.target.value }, { ctaTextColor: e.target.value })} className="w-5 h-5 rounded cursor-pointer bg-transparent" />
            </label>
            <label className="min-h-[34px] text-[11px] font-medium text-[var(--studio-text)] flex items-center justify-between bg-[var(--studio-surface)] px-2 py-1 rounded-lg border border-[var(--studio-border)]">
              <span>Bord</span>
              <input type="color" aria-label="Couleur de bordure du bouton" data-testid="section-button-border-color" value={styles.buttonBorderColor || activeTheme.primaryColor} onChange={(e) => syncHeroAndStyles({ buttonBorderColor: e.target.value }, { ctaBorderColor: e.target.value })} className="w-5 h-5 rounded cursor-pointer bg-transparent" />
            </label>
          </div>
        </div>
      )}
    </>
  );
};
