import React, { useState } from "react";
import { ChevronDown, ChevronUp, Frame, RotateCcw } from "lucide-react";
import type {
  CustomPageTheme,
  HeroBannerSettings,
  HeroLayoutModelId,
  HeroTextFrameConfig,
} from "../../../../../../domains/seller/customPage.types";
import type { ResolvedHeroDeviceProfile } from "../../../../../../components/Store/sections/hero/heroResponsiveHelper";
import {
  HERO_TEXT_FRAME_PRESETS,
  resolveHeroTextFrame,
} from "../../../../../../components/Store/sections/hero/heroTextFrameHelper";
import { resolveHeroRenderEngine } from "../../../../../../components/Store/sections/hero/heroLayoutModels";
import {
  HeroTextFrameTabId,
  HeroTextFrameTabPanels,
} from "./HeroTextFrameTabPanels";
import { HeroTextFrameTransparencyBar } from "./HeroTextFrameTransparencyBar";

interface HeroTextFrameControlsProps {
  activeModel: HeroLayoutModelId;
  settings: Partial<HeroBannerSettings>;
  theme: CustomPageTheme;
  profile: ResolvedHeroDeviceProfile;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
}

const FRAME_TABS: ReadonlyArray<{ id: HeroTextFrameTabId; label: string }> = [
  { id: "fond", label: "Fond & Verre" },
  { id: "bordure", label: "Bordure" },
  { id: "taille", label: "Taille & Place" },
];

export const HeroTextFrameControls: React.FC<HeroTextFrameControlsProps> = ({
  activeModel,
  settings,
  theme,
  profile,
  onSettingsChange,
}) => {
  const engine = resolveHeroRenderEngine(activeModel);
  const isGalleryDocked =
    engine === "gallery" &&
    (settings.textFrame?.placement === "docked-below" || settings.textFrame?.placement === "docked-above");
  const isBentoCentered =
    engine === "diptych" &&
    (profile.textPosition9 === "center" || profile.textPosition9 === "top-center" || profile.textPosition9 === "bottom-center");
  const defaultEnabled = (engine === "gallery" && !isGalleryDocked) || isBentoCentered;
  const resolved = resolveHeroTextFrame(settings, theme, profile, defaultEnabled);
  const [isOpen, setIsOpen] = useState<boolean>(defaultEnabled || resolved.enabled);
  const [activeTab, setActiveTab] = useState<HeroTextFrameTabId>("fond");

  React.useEffect(() => {
    if (defaultEnabled) setIsOpen(true);
  }, [defaultEnabled]);

  const patchFrame = (patch: Partial<HeroTextFrameConfig>): void => {
    const next: HeroTextFrameConfig = {
      ...(settings.textFrame || {}),
      ...patch,
    };
    onSettingsChange("textFrame", next);
  };

  const applyPreset = (presetConfig: HeroTextFrameConfig): void => {
    const cur = settings.textFrame || {};
    onSettingsChange("textFrame", {
      ...presetConfig,
      ...(cur.placement ? { placement: cur.placement } : {}),
      ...(typeof cur.paddingXPx === "number" ? { paddingXPx: cur.paddingXPx } : {}),
      ...(typeof cur.paddingYPx === "number" ? { paddingYPx: cur.paddingYPx } : {}),
      ...(typeof cur.maxWidthPx === "number" ? { maxWidthPx: cur.maxWidthPx } : {}),
      ...(typeof cur.borderRadiusPx === "number" ? { borderRadiusPx: cur.borderRadiusPx } : {}),
    });
  };

  const handleToggleEnabled = (checked: boolean): void => {
    patchFrame({ enabled: checked });
    if (checked && !isOpen) setIsOpen(true);
  };

  const handleReset = (): void => {
    onSettingsChange("textFrame", undefined);
  };

  return (
    <div
      data-testid="hero-text-frame-panel"
      className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[var(--studio-surface-elevated)] border-b border-[var(--studio-border)]">
        <button
          type="button"
          data-testid="hero-text-frame-expand"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className="min-h-[34px] sm:min-h-0 flex items-center gap-1.5 text-start text-[12px] font-semibold text-[var(--studio-black)] cursor-pointer"
        >
          <Frame className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
          <span>Cadre du texte</span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
          )}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {Boolean(settings.textFrame) && (
            <button
              type="button"
              data-testid="hero-text-frame-reset"
              title="Réinitialiser le cadre par défaut"
              onClick={handleReset}
              className="min-h-[32px] sm:h-6 px-2 sm:px-1.5 rounded text-[10.5px] font-medium text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Défaut</span>
            </button>
          )}
          <label className="min-h-[32px] sm:min-h-0 flex items-center gap-1.5 text-[11px] font-medium text-[var(--studio-text)] cursor-pointer shrink-0">
            <input
              type="checkbox"
              data-testid="hero-text-frame-toggle"
              checked={resolved.enabled}
              onChange={(e) => handleToggleEnabled(e.target.checked)}
              className="accent-[var(--studio-primary)]"
            />
            <span>{resolved.enabled ? "Activé" : "Masqué"}</span>
          </label>
        </div>
      </div>

      {isOpen && (
        <div className="p-3 space-y-3">
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[var(--studio-muted)] block">Styles rapides du cadre</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-1">
              {HERO_TEXT_FRAME_PRESETS.map((preset) => {
                const isNone = preset.config.enabled === false;
                const swatchStyle: React.CSSProperties = isNone
                  ? { background: "transparent", border: "1px dashed #94A3B8" }
                  : preset.config.fillMode === "gradient"
                    ? {
                        background: `linear-gradient(${preset.config.gradientAngle ?? 135}deg, ${preset.config.bgColor}, ${preset.config.gradientColor2})`,
                        border: `1px solid ${preset.config.borderColor || "#CBD5E1"}`,
                      }
                    : {
                        backgroundColor: preset.config.opacity === 0 ? "transparent" : preset.config.bgColor,
                        border: `1px solid ${preset.config.borderColor || "#CBD5E1"}`,
                      };

                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`hero-text-frame-preset-${preset.id}`}
                    onClick={() => applyPreset(preset.config)}
                    className="min-h-[36px] sm:h-7 px-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-1.5 text-[11px] sm:text-[10.5px] font-medium text-[var(--studio-text)] transition-colors cursor-pointer min-w-0"
                  >
                    <span className="w-3 h-3 rounded-[3px] shrink-0" style={swatchStyle} />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <HeroTextFrameTransparencyBar resolved={resolved} onPatchFrame={patchFrame} />

          <div role="tablist" aria-label="Options du cadre de texte" className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-[var(--studio-surface-hover)]">
            {FRAME_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                data-testid={`hero-text-frame-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] sm:h-7 px-1 rounded text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                  activeTab === tab.id
                    ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] shadow-xs"
                    : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!resolved.enabled && activeTab !== "taille" && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[11px] text-[var(--studio-muted)]">
              <span>Cadre masqué : ajuster un réglage le réactivera.</span>
              <button
                type="button"
                onClick={() => patchFrame({ enabled: true })}
                className="px-2 py-0.5 rounded bg-[var(--studio-primary)] text-[var(--studio-white)] font-medium shrink-0 cursor-pointer"
              >
                Activer
              </button>
            </div>
          )}

          <HeroTextFrameTabPanels
            activeTab={activeTab}
            activeModel={activeModel}
            resolved={resolved}
            onPatchFrame={patchFrame}
          />
        </div>
      )}
    </div>
  );
};
