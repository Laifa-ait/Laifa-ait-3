import React, { useState } from "react";
import { Monitor, Tablet, Smartphone, RotateCcw, EyeOff, CheckCircle2 } from "lucide-react";
import type { CustomPageSection, CustomPageSectionStyles, CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import {
  resolveResponsiveSectionValues, StudioViewportDevice, SectionResponsiveConfig, DeviceResponsiveOverride, ResolvedSectionResponsiveValues,
} from "../../../../../components/Store/sections/responsiveInheritanceHelper";
import { useStudioStore } from "../../store/useStudioStore";

interface SectionResponsiveTabProps {
  section?: CustomPageSection;
  settings: Record<string, unknown>;
  styles?: CustomPageSectionStyles;
  theme?: CustomPageTheme;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  onStylesChange?: (fieldOrPatch: keyof CustomPageSectionStyles | Partial<CustomPageSectionStyles>, value?: unknown) => void;
}

const DEVICE_TABS: Array<{ id: StudioViewportDevice; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "desktop", label: "Ordinateur", sub: "Par défaut", icon: Monitor },
  { id: "tablet", label: "Tablette", sub: "Personnalisé", icon: Tablet },
  { id: "mobile", label: "Mobile", sub: "Personnalisé", icon: Smartphone },
];

export const SectionResponsiveTab: React.FC<SectionResponsiveTabProps> = ({
  section, settings, styles = {}, theme, onSettingsChange, onStylesChange,
}) => {
  const studioViewport = useStudioStore((s) => s.viewport);
  const setStudioViewport = useStudioStore((s) => s.setViewport);
  const [activeDevice, setActiveDevice] = useState<StudioViewportDevice>(studioViewport || "desktop");
  React.useEffect(() => { if (studioViewport) setActiveDevice(studioViewport); }, [studioViewport]);

  const handleSelectDevice = (dev: StudioViewportDevice) => { setActiveDevice(dev); setStudioViewport(dev); };
  const syntheticSection: CustomPageSection = section || {
    id: "preview", type: "hero_banner", title: "", isVisible: true, order: 0,
    settings: settings as CustomPageSection["settings"], styles,
  };
  const isHero = syntheticSection.type === "hero_banner";
  const resolved = resolveResponsiveSectionValues(syntheticSection, theme, activeDevice);
  const responsiveConfig = ((settings.responsive || {}) as SectionResponsiveConfig);
  const currentDeviceOverrides: DeviceResponsiveOverride =
    activeDevice === "tablet" ? responsiveConfig.tablet || {} : activeDevice === "mobile" ? responsiveConfig.mobile || {} : {};
  const activeHeroDevKey = activeDevice === "mobile" ? "heroMobileConfig" : activeDevice === "tablet" ? "heroTabletConfig" : "heroDesktopConfig";
  const activeHeroDevCfg = (isHero ? settings[activeHeroDevKey] : undefined) as Record<string, unknown> | undefined;

  const updateDeviceOverride = (patch: Partial<DeviceResponsiveOverride>) => {
    if (activeDevice === "desktop") {
      const desktopPatch: Record<string, unknown> = {};
      const nextHeroDesk: Record<string, unknown> = { ...(activeHeroDevCfg || {}) };
      let heroDeskTouched = false;
      if ("titleFontSizePx" in patch) {
        desktopPatch.titleFontSizePx = patch.titleFontSizePx;
        if (isHero) { nextHeroDesk.titleFontSizePx = patch.titleFontSizePx; heroDeskTouched = true; }
      }
      if ("bodyFontSizePx" in patch) {
        desktopPatch.bodyFontSizePx = patch.bodyFontSizePx;
        if (isHero) { desktopPatch.subtitleFontSizePx = patch.bodyFontSizePx; nextHeroDesk.subtitleFontSizePx = patch.bodyFontSizePx; heroDeskTouched = true; }
      }
      if ("textAlignment" in patch) {
        desktopPatch.textAlignment = patch.textAlignment;
        if (isHero) {
          const curPos = (settings.textPosition9 as string) || (settings.contentPosition as string) || "center-left";
          const vPart = curPos.includes("top") ? "top" : curPos.includes("bottom") ? "bottom" : "center";
          const nextPos = vPart === "center" && patch.textAlignment === "center" ? "center" : `${vPart}-${patch.textAlignment}`;
          desktopPatch.contentPosition = nextPos;
          desktopPatch.textPosition9 = nextPos;
          nextHeroDesk.textAlign = patch.textAlignment;
          nextHeroDesk.textPosition9 = nextPos;
          heroDeskTouched = true;
        }
      }
      if (heroDeskTouched) desktopPatch.heroDesktopConfig = nextHeroDesk;
      if ("columns" in patch) desktopPatch.columnsDesktop = patch.columns;
      if ("hidden" in patch) desktopPatch.hideOnDesktop = patch.hidden;
      if (Object.keys(desktopPatch).length > 0) onSettingsChange(desktopPatch);
      if ("paddingY" in patch && onStylesChange) onStylesChange("paddingY", patch.paddingY);
      if ("paddingX" in patch && onStylesChange) onStylesChange("paddingX", patch.paddingX);
      return;
    }

    const nextDeviceObj: DeviceResponsiveOverride = { ...currentDeviceOverrides, ...patch };
    Object.keys(nextDeviceObj).forEach((k) => {
      if (nextDeviceObj[k as keyof DeviceResponsiveOverride] === undefined) delete nextDeviceObj[k as keyof DeviceResponsiveOverride];
    });
    const legacySync: Record<string, unknown> = {};
    if (activeDevice === "mobile" && "hidden" in patch) legacySync.hideOnMobile = Boolean(patch.hidden);
    if (activeDevice === "tablet" && "hidden" in patch) legacySync.hideOnTablet = Boolean(patch.hidden);
    if (isHero && ("titleFontSizePx" in patch || "bodyFontSizePx" in patch || "textAlignment" in patch)) {
      const nextHeroDev: Record<string, unknown> = { ...(activeHeroDevCfg || {}) };
      if ("titleFontSizePx" in patch) nextHeroDev.titleFontSizePx = patch.titleFontSizePx;
      if ("bodyFontSizePx" in patch) nextHeroDev.subtitleFontSizePx = patch.bodyFontSizePx;
      if ("textAlignment" in patch) nextHeroDev.textAlign = patch.textAlignment;
      legacySync[activeHeroDevKey] = nextHeroDev;
    }
    onSettingsChange({ ...legacySync, responsive: { ...responsiveConfig, [activeDevice]: nextDeviceObj } });
  };

  const clearDeviceOverrides = (device: "tablet" | "mobile") => {
    const nextResponsive: SectionResponsiveConfig = { ...responsiveConfig };
    delete nextResponsive[device];
    const patch: Record<string, unknown> = { responsive: nextResponsive };
    if (device === "mobile") patch.hideOnMobile = false;
    if (device === "tablet") patch.hideOnTablet = false;
    if (isHero) {
      const devKey = device === "mobile" ? "heroMobileConfig" : "heroTabletConfig";
      const cleanedHero = { ...((settings[devKey] as Record<string, unknown> | undefined) || {}) };
      delete cleanedHero.titleFontSizePx;
      delete cleanedHero.subtitleFontSizePx;
      delete cleanedHero.textAlign;
      patch[devKey] = Object.keys(cleanedHero).length > 0 ? cleanedHero : undefined;
    }
    onSettingsChange(patch);
  };

  const hasHeroDeviceTypoOverride = Boolean(
    isHero && activeDevice !== "desktop" &&
    (activeHeroDevCfg?.titleFontSizePx !== undefined || activeHeroDevCfg?.subtitleFontSizePx !== undefined || activeHeroDevCfg?.textAlign !== undefined)
  );
  const hasAnyOverride = activeDevice !== "desktop" && (Object.keys(currentDeviceOverrides).length > 0 || hasHeroDeviceTypoOverride);

  const renderResetBtn = (key: keyof DeviceResponsiveOverride, show: boolean) =>
    activeDevice !== "desktop" && show ? (
      <button type="button" title="Revenir au réglage par défaut" aria-label={`Réinitialiser ${key}`} onClick={() => updateDeviceOverride({ [key]: undefined })} className="p-1 rounded border border-[var(--studio-border)] text-[var(--studio-muted)] hover:text-[var(--studio-black)] cursor-pointer shrink-0">
        <RotateCcw className="w-3 h-3" />
      </button>
    ) : null;

  const renderSourceBadge = (field: keyof ResolvedSectionResponsiveValues["inheritanceSource"]) => {
    const src = resolved.inheritanceSource[field];
    if (activeDevice === "desktop") {
      return <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--studio-surface-subtle)] text-[var(--studio-muted)]">Par défaut</span>;
    }
    if (src === activeDevice) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--studio-primary)] text-[var(--studio-white)]">
          <CheckCircle2 className="w-2.5 h-2.5" /> Propre à {activeDevice === "mobile" ? "Mobile" : "Tablette"}
        </span>
      );
    }
    return (
      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--studio-surface-subtle)] text-[var(--studio-muted)] border border-[var(--studio-border)]">
        Copié ({src === "tablet" ? "Tablette" : "Ordinateur"})
      </span>
    );
  };

  return (
    <div className="space-y-4 select-none" data-testid="section-responsive-tab">
      <div className="grid grid-cols-3 gap-1 bg-[var(--studio-surface-subtle)] p-1 rounded-lg border border-[var(--studio-border)]">
        {DEVICE_TABS.map((dev) => {
          const Icon = dev.icon;
          const isAct = activeDevice === dev.id;
          return (
            <button key={dev.id} type="button" data-testid={`responsive-device-${dev.id}`} aria-pressed={isAct} onClick={() => handleSelectDevice(dev.id)} className={`py-2 px-2 rounded-md flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${isAct ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] shadow-2xs font-semibold" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"}`}>
              <Icon className="w-4 h-4" />
              <span className="text-[11px] leading-tight">{dev.label}</span>
              <span className="text-[9.5px] opacity-70">{dev.sub}</span>
            </button>
          );
        })}
      </div>

      <div className="p-2.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] flex items-center justify-between gap-2 text-[11px] text-[var(--studio-muted)]">
        <span>
          {activeDevice === "desktop"
            ? "Les réglages Ordinateur s'appliquent partout par défaut."
            : `Ajustez ${activeDevice === "mobile" ? "Mobile" : "Tablette"} sans toucher à l'ordinateur.`}
        </span>
        {activeDevice !== "desktop" && hasAnyOverride && (
          <button type="button" data-testid={`reset-overrides-${activeDevice}`} onClick={() => clearDeviceOverrides(activeDevice)} className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--studio-surface-elevated)] border border-[var(--studio-border)] text-[var(--studio-black)] font-medium hover:bg-[var(--studio-surface-hover)] cursor-pointer">
            <RotateCcw className="w-3 h-3" /><span>Réinitialiser</span>
          </button>
        )}
      </div>

      {[
        { key: "titleFontSizePx" as const, label: "Taille du titre", min: 18, max: 64, step: 1, val: resolved.titleFontSizePx, testId: "responsive-title-size-slider", valTestId: "resolved-title-size", showReset: currentDeviceOverrides.titleFontSizePx !== undefined || activeHeroDevCfg?.titleFontSizePx !== undefined },
        { key: "bodyFontSizePx" as const, label: "Taille du texte", min: 12, max: 22, step: 1, val: resolved.bodyFontSizePx, testId: "responsive-body-size-slider", showReset: currentDeviceOverrides.bodyFontSizePx !== undefined || activeHeroDevCfg?.subtitleFontSizePx !== undefined },
        { key: "paddingY" as const, label: "Espace haut et bas", min: 0, max: 120, step: 4, val: resolved.paddingY, testId: "responsive-padding-y-slider", showReset: currentDeviceOverrides.paddingY !== undefined },
        { key: "paddingX" as const, label: "Espace gauche et droite", min: 0, max: 64, step: 4, val: resolved.paddingX, testId: "responsive-padding-x-slider", showReset: currentDeviceOverrides.paddingX !== undefined },
      ].map((s) => (
        <div key={s.key} className="space-y-1.5 pt-2 border-t border-[var(--studio-border)] tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-[var(--studio-black)]">{s.label}</span>
            <div className="flex items-center gap-1.5">
              {renderSourceBadge(s.key)}
              <span className="font-mono text-xs font-semibold text-[var(--studio-black)]" data-testid={s.valTestId}>{s.val}px</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input type="range" min={s.min} max={s.max} step={s.step} data-testid={s.testId} value={s.val} onChange={(e) => updateDeviceOverride({ [s.key]: Number(e.target.value) })} className="flex-1 accent-[var(--studio-primary)] cursor-pointer" />
            {renderResetBtn(s.key, s.showReset)}
          </div>
        </div>
      ))}

      {["featured_products", "new_arrivals", "best_sellers", "product_grid", "featured_categories", "curated_collections", "verified_reviews"].includes(syntheticSection.type) && (
        <div className="space-y-1.5 pt-2 border-t border-[var(--studio-border)]" data-testid="responsive-columns-control">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-[var(--studio-black)]">Colonnes ({activeDevice === "desktop" ? "Ordinateur" : activeDevice === "tablet" ? "Tablette" : "Mobile"})</span>
            <div className="flex items-center gap-1.5">{renderSourceBadge("columns")}{renderResetBtn("columns", currentDeviceOverrides.columns !== undefined)}</div>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {([1, 2, 3, 4] as const).map((cols) => (
              <button key={cols} type="button" data-testid={`responsive-col-btn-${cols}`} onClick={() => updateDeviceOverride({ columns: cols })} className={`h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${resolved.columns === cols ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"}`}>
                {cols} col.
              </button>
            ))}
          </div>
        </div>
      )}

      {syntheticSection.type !== "kinetic_marquee" && (
        <div className="space-y-1.5 pt-2 border-t border-[var(--studio-border)]">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-[var(--studio-black)]">Alignement du texte</span>
            <div className="flex items-center gap-1.5">{renderSourceBadge("textAlignment")}{renderResetBtn("textAlignment", currentDeviceOverrides.textAlignment !== undefined || activeHeroDevCfg?.textAlign !== undefined)}</div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {([{ id: "left", label: "Début" }, { id: "center", label: "Centre" }, { id: "right", label: "Fin" }] as const).map((al) => (
              <button key={al.id} type="button" onClick={() => updateDeviceOverride({ textAlignment: al.id })} className={`h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${resolved.textAlignment === al.id ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"}`}>{al.label}</button>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[var(--studio-border)] space-y-2">
        <label className="flex items-center justify-between gap-2 cursor-pointer text-[11.5px] text-[var(--studio-black)] p-2.5 bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] rounded-lg border border-[var(--studio-border)]">
          <span className="flex items-center gap-2 font-medium">
            <EyeOff className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
            <span>Masquer sur {activeDevice === "desktop" ? "Ordinateur" : activeDevice === "tablet" ? "Tablette" : "Mobile"}</span>
          </span>
          <input type="checkbox" data-testid={`hide-on-${activeDevice}`} checked={resolved.isHiddenOnViewport} onChange={(e) => updateDeviceOverride({ hidden: e.target.checked })} className="rounded border-[var(--studio-border)] accent-[var(--studio-primary)] cursor-pointer" />
        </label>
      </div>
    </div>
  );
};
