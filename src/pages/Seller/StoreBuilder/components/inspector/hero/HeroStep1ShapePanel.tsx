import React from "react";
import { Check, Monitor, Smartphone, Tablet } from "lucide-react";
import type { CustomPageTheme, HeroBannerSettings, HeroDeviceMeasureConfig, HeroLayoutModelId } from "../../../../../../domains/seller/customPage.types";
import type { ResolvedHeroDeviceProfile } from "../../../../../../components/Store/sections/hero/heroResponsiveHelper";
import { LOCKED_THEME_PRESETS, type ThemeColorSchemeId, resolveActiveLockedThemePreset } from "../../../constants/lockedThemePresets";
import {
  EXTENDED_HERO_VARIANTS,
  QUICK_START_HERO_VARIANTS,
  resolveHeroVariantDefinition,
  type HeroVariantDefinition,
} from "./heroVariantCatalog";
import { HeroFreeFrameControls } from "./HeroFreeFrameControls";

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
  onSelectModel: (id: HeroLayoutModelId) => void;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  onDeviceConfigChange: (patch: Partial<HeroDeviceMeasureConfig>, rootSettingsPatch?: Record<string, unknown>) => void;
}

const SEMANTIC_HEIGHTS: Array<{ id: "sm" | "md" | "lg"; label: string; hint: string }> = [
  { id: "sm", label: "S", hint: "Compacte" },
  { id: "md", label: "M", hint: "Équilibrée" },
  { id: "lg", label: "L", hint: "Éditoriale" },
];

const SCHEME_CHOICES: Array<{ id: ThemeColorSchemeId; label: string }> = [
  { id: "light", label: "Clair" },
  { id: "sand", label: "Sable" },
  { id: "dark", label: "Sombre" },
];

export const HeroStep1ShapePanel: React.FC<HeroStep1ShapePanelProps> = ({
  deviceTab,
  profile,
  typedSettings,
  storeTheme,
  inputClass,
  onChangeDeviceTab,
  onSelectModel,
  onSettingsChange,
  onDeviceConfigChange,
}) => {
  const activeDef = resolveHeroVariantDefinition(profile.heroLayout);
  const currentHeight: "sm" | "md" | "lg" =
    typedSettings.bannerHeight === "sm" || typedSettings.bannerHeight === "lg" ? typedSettings.bannerHeight : "md";
  const rawScheme = (typedSettings as unknown as Record<string, unknown>).colorScheme;
  const activeScheme: ThemeColorSchemeId =
    rawScheme === "dark" || rawScheme === "sand" || rawScheme === "light" ? rawScheme : "light";
  const activePreset = resolveActiveLockedThemePreset(storeTheme || LOCKED_THEME_PRESETS[0].theme);

  const handleVariantPick = (variant: HeroVariantDefinition) => {
    onSettingsChange({
      heroLayout: variant.id,
      containerMode: variant.isFullBleed ? "full" : "contained",
      fullTopWidth: variant.isFullBleed,
      bannerFloating: false,
      ...(variant.isFullBleed
        ? { overlayEnabled: true, overlayOpacity: Math.max(35, Number(typedSettings.overlayOpacity || 0)) }
        : {}),
    });
    if (variant.id !== "minimal") onSelectModel(variant.id);
  };

  const handleHeightPick = (size: "sm" | "md" | "lg") => {
    const px = size === "sm" ? 300 : size === "lg" ? 520 : 400;
    onDeviceConfigChange({ heightPx: px }, { bannerHeight: size, heightPx: px });
  };

  const handleSchemePick = (schemeId: ThemeColorSchemeId) => {
    const tokens = activePreset.schemes[schemeId];
    onSettingsChange({
      colorScheme: schemeId,
      bannerBgColor: tokens.bg,
      titleColor: tokens.ink,
      subtitleColor: tokens.muted,
      ctaBgColor: schemeId === "dark" ? tokens.ink : activePreset.theme.buttonColor,
      ctaTextColor: schemeId === "dark" ? tokens.bg : activePreset.theme.buttonTextColor,
      ...(typedSettings.textFrame
        ? { textFrame: { ...typedSettings.textFrame, bgColor: tokens.bg, gradientColor2: undefined, borderColor: schemeId === "dark" ? "#FFFFFF" : "#0F172A" } }
        : {}),
    });
  };

  const currentShadow = typedSettings.bannerShadow || "none";

  return (
    <div className="space-y-4 select-none" data-testid="hero-step-panel-1">
      <div className="space-y-2">
        <span className="block text-[12px] font-semibold text-slate-900">Aperçu par écran</span>
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
          {([
            { id: "desktop" as const, label: "Ordinateur", icon: Monitor },
            { id: "tablet" as const, label: "Tablette", icon: Tablet },
            { id: "mobile" as const, label: "Mobile", icon: Smartphone },
          ]).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`hero-device-tab-${id}`}
              onClick={() => onChangeDeviceTab(id)}
              className={`h-8 px-2 rounded-md text-[11.5px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                deviceTab === id ? "bg-white text-slate-900 font-semibold shadow-2xs" : "text-slate-600 hover:text-slate-900 font-medium"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-200">
        <span className="block text-[12px] font-semibold text-slate-900">Variantes de mise en page (16 débloquées)</span>
        <div className="grid grid-cols-1 gap-1.5" data-testid="hero-locked-variants-group">
          {QUICK_START_HERO_VARIANTS.map((variant) => {
            const isSelected = profile.heroLayout === variant.id;
            return (
              <button
                key={variant.id} type="button" data-testid={variant.testId} aria-pressed={isSelected}
                onClick={() => handleVariantPick(variant)}
                className={`p-2.5 rounded-lg border text-start transition-colors cursor-pointer ${
                  isSelected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[12px] font-semibold">
                  <span>{variant.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </div>
                <p className={`text-[11px] mt-0.5 leading-snug ${isSelected ? "text-slate-200" : "text-slate-500"}`}>{variant.description}</p>
              </button>
            );
          })}
        </div>
        <span className="block text-[11px] font-medium text-slate-500 pt-1">
          Atelier créatif ({EXTENDED_HERO_VARIANTS.length} variantes supplémentaires)
        </span>
        <div className="grid grid-cols-2 gap-1.5" data-testid="hero-all-variants-grid">
          {EXTENDED_HERO_VARIANTS.map((variant) => {
            const isSelected = profile.heroLayout === variant.id;
            return (
              <button
                key={variant.id} type="button" data-testid={variant.testId} aria-pressed={isSelected}
                onClick={() => handleVariantPick(variant)} title={variant.description}
                className={`px-2 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                  isSelected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-semibold leading-tight">
                  <span className="truncate">{variant.label}</span>
                  {isSelected && <Check className="w-3 h-3 shrink-0" />}
                </div>
                <span className={`block text-[9.5px] mt-0.5 uppercase tracking-wide ${isSelected ? "text-slate-300" : "text-slate-400"}`}>
                  {variant.category}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-200">
        <span className="block text-[12px] font-semibold text-slate-900">Hauteur rapide</span>
        <div className="grid grid-cols-3 gap-1.5" data-testid="hero-semantic-height-group">
          {SEMANTIC_HEIGHTS.map((h) => (
            <button
              key={h.id}
              type="button"
              data-testid={`hero-height-semantic-${h.id}`}
              aria-pressed={currentHeight === h.id}
              onClick={() => handleHeightPick(h.id)}
              className={`py-2 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                currentHeight === h.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
              }`}
            >
              <span className="block text-[13px] font-semibold leading-none">{h.label}</span>
              <span className={`block text-[10px] mt-1 ${currentHeight === h.id ? "text-slate-200" : "text-slate-500"}`}>{h.hint}</span>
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

      <div className="space-y-2 pt-3 border-t border-slate-200">
        <span className="block text-[12px] font-semibold text-slate-900">Schéma colorimétrique (dérivé du thème)</span>
        <div className="grid grid-cols-3 gap-1.5" data-testid="hero-scheme-group">
          {SCHEME_CHOICES.map((s) => {
            const tokens = activePreset.schemes[s.id];
            const active = activeScheme === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`hero-scheme-${s.id}`}
                aria-pressed={active}
                onClick={() => handleSchemePick(s.id)}
                className={`py-2 px-2 rounded-lg border flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                  active ? "border-slate-900 ring-1 ring-slate-900/20 bg-white" : "border-slate-200 bg-white hover:border-slate-400"
                }`}
              >
                <span className="w-6 h-3 rounded-sm border border-black/15" style={{ backgroundColor: tokens.bg }} aria-hidden="true" />
                <span className="text-[11px] font-medium text-slate-900">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeDef.isSplitLike && (
        <div className="space-y-2 pt-3 border-t border-slate-200">
          <span className="block text-[12px] font-semibold text-slate-900">Position de la photo</span>
          <div className="grid grid-cols-2 gap-1.5">
            <select data-testid="hero-image-side-select" value={typedSettings.imageSide || "right"} onChange={(e) => onSettingsChange("imageSide", e.target.value)} className={inputClass}>
              <option value="right">Photo à droite</option>
              <option value="left">Photo à gauche</option>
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
