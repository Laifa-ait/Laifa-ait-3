import React from "react";
import { Check, Monitor, Smartphone, Tablet } from "lucide-react";
import type { CustomPageTheme, HeroBannerSettings, HeroDeviceMeasureConfig, HeroLayoutModelId } from "../../../../../../domains/seller/customPage.types";
import type { ResolvedHeroDeviceProfile } from "../../../../../../components/Store/sections/hero/heroResponsiveHelper";
import {
  EXTENDED_HERO_VARIANTS,
  QUICK_START_HERO_VARIANTS,
  resolveHeroVariantDefinition,
  type HeroVariantDefinition,
} from "./heroVariantCatalog";
import { HeroFreeFrameControls } from "./HeroFreeFrameControls";
import { HeroDeviceAdaptationBar } from "./HeroDeviceAdaptationBar";
import { HeroModelWireframe } from "./HeroModelWireframes";

interface HeroStep1ShapePanelProps {
  deviceTab: "desktop" | "tablet" | "mobile";
  profile: ResolvedHeroDeviceProfile;
  typedSettings: HeroBannerSettings;
  storeTheme?: CustomPageTheme;
  pendingAdaptation: HeroDeviceMeasureConfig | null;
  hasCustomDeviceProfile?: boolean;
  inputClass: string;
  onChangeDeviceTab: (dev: "desktop" | "tablet" | "mobile") => void;
  onRequestAdaptation: () => void;
  onConfirmAdaptation: () => void;
  onCancelAdaptation: () => void;
  onResetDeviceProfile?: () => void;
  onSelectModel: (id: HeroLayoutModelId, extraPatch?: Record<string, unknown>) => void;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  onDeviceConfigChange: (patch: Partial<HeroDeviceMeasureConfig>, rootSettingsPatch?: Record<string, unknown>) => void;
}

const SEMANTIC_HEIGHTS: Array<{ id: "sm" | "md" | "lg"; label: string; hint: string }> = [
  { id: "sm", label: "S", hint: "Compacte" },
  { id: "md", label: "M", hint: "Équilibrée" },
  { id: "lg", label: "L", hint: "Éditoriale" },
];

const WIREFRAME_IDS = new Set<string>(["cinema-full", "editorial-split", "arch-palace", "atelier-collage", "bento-hero"]);

export const HeroStep1ShapePanel: React.FC<HeroStep1ShapePanelProps> = ({
  deviceTab, profile, typedSettings, pendingAdaptation, hasCustomDeviceProfile = false,
  inputClass, onChangeDeviceTab, onRequestAdaptation, onConfirmAdaptation, onCancelAdaptation,
  onResetDeviceProfile, onSelectModel, onSettingsChange, onDeviceConfigChange,
}) => {
  const activeDef = resolveHeroVariantDefinition(profile.heroLayout);
  const currentHeight: "sm" | "md" | "lg" =
    typedSettings.bannerHeight === "sm" || typedSettings.bannerHeight === "lg" ? typedSettings.bannerHeight : "md";

  const handleVariantPick = (variant: HeroVariantDefinition) => {
    const extraPatch: Record<string, unknown> = {
      containerMode: variant.isFullBleed ? "full" : "contained",
      fullTopWidth: variant.isFullBleed,
      bannerFloating: false,
      ...(variant.isFullBleed
        ? { overlayEnabled: true, overlayOpacity: Math.max(35, Number(typedSettings.overlayOpacity || 0)) }
        : {}),
    };
    onSelectModel(variant.id, extraPatch);
  };

  const handleHeightPick = (size: "sm" | "md" | "lg") => {
    const px = size === "sm" ? 300 : size === "lg" ? 520 : 400;
    onDeviceConfigChange({ heightPx: px }, { bannerHeight: size, heightPx: px });
  };

  const currentShadow = typedSettings.bannerShadow || "none";

  return (
    <div className="space-y-4 select-none" data-testid="hero-step-panel-1">
      <div className="space-y-2">
        <span className="block text-[12px] font-semibold text-[var(--studio-black)]">Aperçu par écran</span>
        <div className="grid grid-cols-3 gap-1 bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] p-1 rounded-lg">
          {([
            { id: "desktop" as const, label: "Ordinateur", icon: Monitor },
            { id: "tablet" as const, label: "Tablette", icon: Tablet },
            { id: "mobile" as const, label: "Mobile", icon: Smartphone },
          ]).map(({ id, label, icon: Icon }) => (
            <button
              key={id} type="button" data-testid={`hero-device-tab-${id}`} aria-pressed={deviceTab === id}
              onClick={() => onChangeDeviceTab(id)}
              className={`min-h-[38px] sm:h-8 px-1.5 sm:px-2 rounded-md text-[11px] sm:text-[11.5px] flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer min-w-0 ${
                deviceTab === id ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{label}</span>
            </button>
          ))}
        </div>
        <HeroDeviceAdaptationBar
          deviceTab={deviceTab}
          pendingAdaptation={pendingAdaptation}
          hasCustomDeviceProfile={hasCustomDeviceProfile}
          onRequestAdaptation={onRequestAdaptation}
          onConfirmAdaptation={onConfirmAdaptation}
          onCancelAdaptation={onCancelAdaptation}
          onResetDeviceProfile={onResetDeviceProfile}
        />
      </div>

      <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]">
        <span className="block text-[12px] font-semibold text-[var(--studio-black)]">Variantes de mise en page (16 débloquées)</span>
        <div className="grid grid-cols-1 gap-1.5" data-testid="hero-locked-variants-group">
          {QUICK_START_HERO_VARIANTS.map((variant) => {
            const isSelected = profile.heroLayout === variant.id;
            return (
              <button
                key={variant.id} type="button" data-testid={variant.testId} aria-pressed={isSelected}
                onClick={() => handleVariantPick(variant)}
                className={`p-2 min-h-[56px] rounded-lg border text-start transition-colors cursor-pointer flex items-center gap-2.5 min-w-0 ${
                  isSelected ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] hover:border-[var(--studio-border-strong)]"
                }`}
              >
                {WIREFRAME_IDS.has(variant.id) && (
                  <span className="w-[68px] sm:w-[74px] shrink-0">
                    <HeroModelWireframe modelId={variant.id} active={isSelected} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[12px] font-semibold">
                    <span className="leading-tight break-words">{variant.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </div>
                  <p className={`text-[11px] mt-0.5 leading-snug line-clamp-2 ${isSelected ? "opacity-85" : "text-[var(--studio-muted)]"}`}>{variant.description}</p>
                </div>
              </button>
            );
          })}
        </div>
        <span className="block text-[11px] font-medium text-[var(--studio-muted)] pt-1">
          Atelier créatif ({EXTENDED_HERO_VARIANTS.length} variantes supplémentaires)
        </span>
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-1.5" data-testid="hero-all-variants-grid">
          {EXTENDED_HERO_VARIANTS.map((variant) => {
            const isSelected = profile.heroLayout === variant.id;
            return (
              <button
                key={variant.id} type="button" data-testid={variant.testId} aria-pressed={isSelected}
                onClick={() => handleVariantPick(variant)} title={variant.description}
                className={`px-2.5 py-2 min-h-[44px] rounded-lg border text-start transition-colors cursor-pointer min-w-0 ${
                  isSelected ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] hover:border-[var(--studio-border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-semibold leading-tight">
                  <span className="truncate">{variant.label}</span>
                  {isSelected && <Check className="w-3 h-3 shrink-0" />}
                </div>
                <span className={`block text-[9.5px] mt-0.5 uppercase tracking-wide ${isSelected ? "opacity-80" : "text-[var(--studio-muted)]"}`}>
                  {variant.category}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]">
        <span className="block text-[12px] font-semibold text-[var(--studio-black)]">Hauteur rapide</span>
        <div className="grid grid-cols-3 gap-1.5" data-testid="hero-semantic-height-group">
          {SEMANTIC_HEIGHTS.map((h) => (
            <button
              key={h.id} type="button" data-testid={`hero-height-semantic-${h.id}`} aria-pressed={currentHeight === h.id}
              onClick={() => handleHeightPick(h.id)}
              className={`min-h-[48px] py-2 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                currentHeight === h.id ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:border-[var(--studio-border-strong)]"
              }`}
            >
              <span className="block text-[13px] font-semibold leading-none">{h.label}</span>
              <span className={`block text-[10px] mt-1 ${currentHeight === h.id ? "opacity-80" : "text-[var(--studio-muted)]"}`}>{h.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <HeroFreeFrameControls
        currentHeightPx={profile.heightPx}
        currentRadiusPx={Number(typedSettings.borderRadiusPx ?? profile.borderRadiusPx ?? 0)}
        currentShadow={currentShadow}
        inputClass={inputClass}
        onDeviceConfigChange={onDeviceConfigChange}
        onSettingsChange={onSettingsChange}
      />

      {activeDef.isSplitLike && (
        <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]">
          <span className="block text-[12px] font-semibold text-[var(--studio-black)]">Position de la photo</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <select data-testid="hero-image-side-select" value={typedSettings.imageSide || "right"} onChange={(e) => onSettingsChange("imageSide", e.target.value)} className={inputClass}>
              <option value="right">Photo à la fin</option>
              <option value="left">Photo au début</option>
            </select>
            <select data-testid="hero-mobile-stack-select" value={typedSettings.mobileStackOrder || "image-first"} onChange={(e) => onSettingsChange("mobileStackOrder", e.target.value)} className={inputClass}>
              <option value="image-first">Mobile : photo en haut</option>
              <option value="text-first">Mobile : texte en haut</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
};
