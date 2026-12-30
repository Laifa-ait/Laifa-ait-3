import React from "react";
import type { HeroBannerSettings, HeroDeviceMeasureConfig } from "../../../../../../domains/seller/customPage.types";

export type HeroBannerShadowOption = NonNullable<HeroBannerSettings["bannerShadow"]>;

interface HeroFreeFrameControlsProps {
  currentHeightPx: number;
  currentRadiusPx: number;
  currentShadow: HeroBannerShadowOption;
  inputClass: string;
  onDeviceConfigChange: (
    patch: Partial<HeroDeviceMeasureConfig>,
    rootSettingsPatch?: Record<string, unknown>
  ) => void;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
}

const SHADOW_OPTIONS: ReadonlyArray<{ value: HeroBannerShadowOption; label: string }> = [
  { value: "none", label: "Aucune" },
  { value: "sm", label: "Légère (sm)" },
  { value: "md", label: "Équilibrée (md)" },
  { value: "lg", label: "Ample (lg)" },
  { value: "xl", label: "Marquée (xl)" },
  { value: "floating", label: "Flottante" },
  { value: "glow", label: "Halo (glow)" },
  { value: "brutal", label: "Brutaliste" },
];

export const HeroFreeFrameControls: React.FC<HeroFreeFrameControlsProps> = ({
  currentHeightPx,
  currentRadiusPx,
  currentShadow,
  inputClass,
  onDeviceConfigChange,
  onSettingsChange,
}) => {
  const safeHeight = Math.min(840, Math.max(240, Math.round(currentHeightPx || 400)));
  const safeRadius = Math.min(48, Math.max(0, Math.round(currentRadiusPx || 0)));

  return (
    <div className="space-y-3 pt-3 border-t border-[var(--studio-border)]" data-testid="hero-free-frame-controls">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="hero-custom-height-range" className="text-[11.5px] font-medium text-[var(--studio-text)]">
            Hauteur libre
          </label>
          <span className="text-[11px] font-semibold tabular-nums text-[var(--studio-black)]">{safeHeight} px</span>
        </div>
        <input
          id="hero-custom-height-range"
          data-testid="hero-custom-height-slider"
          type="range"
          min={240}
          max={840}
          step={10}
          value={safeHeight}
          aria-valuetext={`${safeHeight} pixels`}
          onChange={(e) => {
            const px = Number(e.target.value);
            onDeviceConfigChange({ heightPx: px }, { heightPx: px });
          }}
          className="w-full h-2 accent-[var(--studio-primary)] cursor-pointer"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="hero-border-radius-range" className="text-[11.5px] font-medium text-[var(--studio-text)]">
            Arrondi des coins
          </label>
          <span className="text-[11px] font-semibold tabular-nums text-[var(--studio-black)]">{safeRadius} px</span>
        </div>
        <input
          id="hero-border-radius-range"
          data-testid="hero-border-radius-slider"
          type="range"
          min={0}
          max={48}
          step={2}
          value={safeRadius}
          aria-valuetext={`${safeRadius} pixels`}
          onChange={(e) => onSettingsChange("borderRadiusPx", Number(e.target.value))}
          className="w-full h-2 accent-[var(--studio-primary)] cursor-pointer"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="hero-shadow-select" className="block text-[11.5px] font-medium text-[var(--studio-text)]">
          Ombre du cadre
        </label>
        <select
          id="hero-shadow-select"
          data-testid="hero-shadow-select"
          value={currentShadow}
          onChange={(e) => {
            const val = e.target.value as HeroBannerShadowOption;
            onSettingsChange({
              bannerShadow: val,
              bannerShadowEnabled: val !== "none",
              bannerFloating: val !== "none",
            });
          }}
          className={inputClass}
        >
          {SHADOW_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
