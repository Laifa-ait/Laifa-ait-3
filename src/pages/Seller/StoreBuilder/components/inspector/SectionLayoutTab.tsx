import React from "react";
import { BannerContentPosition, CustomPageSectionStyles } from "../../../../../domains/seller/customPage.types";
import { resolveBannerPosition } from "./controls/AlignmentMatrix3x3";

interface SectionLayoutTabProps {
  sectionType?: string;
  styles: CustomPageSectionStyles;
  settings: Record<string, unknown>;
  onStylesChange: (field: keyof CustomPageSectionStyles, value: unknown) => void;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
}

const SPACING_SCALE = [4, 8, 12, 16, 24, 32, 48, 64];
const GRID_CAPABLE_SECTIONS = new Set<string>([
  "featured_products", "new_arrivals", "best_sellers", "product_grid",
  "featured_categories", "curated_collections", "verified_reviews",
]);

function buildContentPosition(h: "left" | "center" | "right", v: "top" | "center" | "bottom"): BannerContentPosition {
  return v === "center" && h === "center" ? "center" : (`${v}-${h}` as BannerContentPosition);
}

function clearPromoSlidePositionOverrides(slides: unknown): Array<Record<string, unknown>> | undefined {
  if (!Array.isArray(slides)) return undefined;
  const list = slides as Array<Record<string, unknown>>;
  if (!list.some((s) => Boolean(s?.contentPosition))) return undefined;
  return list.map((s) => {
    const { contentPosition: _ignored, ...rest } = s;
    return rest;
  });
}

export const SectionLayoutTab: React.FC<SectionLayoutTabProps> = ({
  sectionType, styles, settings, onStylesChange, onSettingsChange,
}) => {
  const paddingValue =
    typeof styles.paddingY === "number" ? styles.paddingY : { sm: 16, md: 32, lg: 48, xl: 64 }[styles.paddingY || "md"] ?? 32;
  const paddingXValue = typeof styles.paddingX === "number" ? styles.paddingX : 20;
  const columnsDesktop = typeof settings.columnsDesktop === "number" ? settings.columnsDesktop : 4;
  const showColumnsControl = !sectionType || GRID_CAPABLE_SECTIONS.has(sectionType);

  const resolvedPos = resolveBannerPosition(
    (settings.textPosition9 as BannerContentPosition | undefined) || (settings.contentPosition as BannerContentPosition | undefined),
    (settings.textAlignment as "left" | "center" | "right") || "left",
    (settings.verticalAlignment as "top" | "center" | "bottom") || "center"
  );

  const isHero = sectionType === "hero_banner";
  const heroIsFull =
    isHero &&
    (settings.containerMode === "full" || styles.containerWidth === "full" ||
      (Boolean(settings.fullTopWidth) && settings.containerMode !== "contained") ||
      (settings.heroLayout === "cinema-full" && settings.containerMode !== "contained" && styles.containerWidth !== "contained"));

  const handleContainerWidthChange = (widthId: "contained" | "full" | "narrow") => {
    onStylesChange("containerWidth", widthId);
    if (widthId === "full") {
      onStylesChange("paddingX", 0);
      onStylesChange("floatingCard", false);
    } else if (isHero) {
      onStylesChange("floatingCard", false);
      if (styles.paddingX === 0) onStylesChange("paddingX", undefined);
    }
    if (isHero) {
      onSettingsChange({ containerMode: widthId === "full" ? "full" : "contained", fullTopWidth: widthId === "full", bannerFloating: false });
    }
  };

  const widthOptions = isHero
    ? ([
        { id: "full", label: "Plein bord", desc: "Sans limite" },
        { id: "contained", label: "Centré", desc: "Largeur site" },
      ] as const)
    : ([
        { id: "contained", label: "Centré", desc: "Largeur site" },
        { id: "full", label: "Plein bord", desc: "Toute la page" },
        { id: "narrow", label: "Étroit", desc: "Plus serré" },
      ] as const);

  return (
    <div className="space-y-4 select-none" data-testid="section-layout-tab">
      <div className="space-y-1.5">
        <span className="text-[11.5px] font-semibold text-[var(--studio-black)] block">Largeur sur la page</span>
        <div className={`grid gap-1.5 ${isHero ? "grid-cols-2" : "grid-cols-1 min-[360px]:grid-cols-3"}`}>
          {widthOptions.map((item) => {
            const active = isHero
              ? item.id === "full" ? heroIsFull : !heroIsFull
              : (styles.containerWidth || "contained") === item.id;
            return (
              <button
                key={item.id} type="button" data-testid={`layout-width-${item.id}-btn`}
                onClick={() => handleContainerWidthChange(item.id)}
                className={`p-2 min-h-[44px] rounded-lg border text-start cursor-pointer transition-colors ${
                  active ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                <div className="text-[11px] font-medium leading-tight">{item.label}</div>
                <div className={`text-[9.5px] leading-tight mt-0.5 ${active ? "opacity-80" : "text-[var(--studio-muted)]"}`}>{item.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]">
        <div className="flex justify-between items-center gap-2 text-[11.5px] tabular-nums">
          <span className="font-semibold text-[var(--studio-black)]">Espace haut et bas</span>
          <span className="font-mono text-[var(--studio-black)] font-semibold text-xs shrink-0">{paddingValue}px</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-1" data-testid="layout-padding-y-scale">
          {SPACING_SCALE.map((val) => (
            <button
              key={val} type="button" onClick={() => onStylesChange("paddingY", val)}
              className={`min-h-[36px] sm:min-h-[26px] sm:h-6 rounded border text-[11px] sm:text-[10px] font-mono font-medium cursor-pointer ${
                paddingValue === val ? "bg-[var(--studio-primary)] text-[var(--studio-white)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]"
              }`}
            >
              {val}
            </button>
          ))}
        </div>
        <input type="range" min={0} max={120} step={4} value={paddingValue} onChange={(e) => onStylesChange("paddingY", parseInt(e.target.value, 10))} className="w-full min-h-[28px] accent-[var(--studio-primary)] cursor-pointer" />

        {!heroIsFull && (
          <>
            <div className="flex justify-between items-center gap-2 text-[11.5px] pt-1 tabular-nums">
              <span className="font-semibold text-[var(--studio-black)]">Espace gauche et droite</span>
              <span className="font-mono text-[var(--studio-black)] font-semibold text-xs shrink-0">{paddingXValue}px</span>
            </div>
            <input type="range" min={0} max={64} step={4} value={paddingXValue} onChange={(e) => onStylesChange("paddingX", parseInt(e.target.value, 10))} className="w-full min-h-[28px] accent-[var(--studio-primary)] cursor-pointer" />
          </>
        )}
      </div>

      {showColumnsControl && (
        <div className="space-y-1.5 pt-3 border-t border-[var(--studio-border)]" data-testid="layout-columns-control">
          <label className="text-[11.5px] font-semibold text-[var(--studio-black)] block">Nombre de colonnes (Ordinateur)</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {([1, 2, 3, 4] as const).map((cols) => (
              <button
                key={cols} type="button" onClick={() => onSettingsChange("columnsDesktop", cols)}
                className={`min-h-[36px] sm:h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${
                  columnsDesktop === cols ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                {cols} col.
              </button>
            ))}
          </div>
        </div>
      )}

      {sectionType !== "kinetic_marquee" && (
        <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]" data-testid="layout-alignment-control">
          <label className="text-[11.5px] font-semibold text-[var(--studio-black)] block">Alignement du texte</label>
          <div className="grid grid-cols-3 gap-1.5">
            {([{ id: "left", label: "Début" }, { id: "center", label: "Centre" }, { id: "right", label: "Fin" }] as const).map((align) => (
              <button
                key={align.id} type="button"
                onClick={() => {
                  const nextPos = buildContentPosition(align.id, resolvedPos.vertical);
                  const deskCfg = (settings.heroDesktopConfig as Record<string, unknown> | undefined) || {};
                  const cleanedSlides = sectionType === "promo_carousel" ? clearPromoSlidePositionOverrides(settings.slides) : undefined;
                  onSettingsChange({
                    textAlignment: align.id, contentPosition: nextPos,
                    ...(cleanedSlides ? { slides: cleanedSlides } : {}),
                    ...(isHero ? { textPosition9: nextPos, heroDesktopConfig: { ...deskCfg, textPosition9: nextPos, textAlign: align.id } } : {}),
                  });
                }}
                className={`min-h-[36px] sm:h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${
                  resolvedPos.horizontal === align.id ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)] font-semibold" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                {align.label}
              </button>
            ))}
          </div>

          {(!sectionType || isHero || sectionType === "promo_carousel") && (
            <div className="grid grid-cols-3 gap-1.5" data-testid="layout-vertical-alignment-control">
              {([{ id: "top", label: "Haut" }, { id: "center", label: "Milieu" }, { id: "bottom", label: "Bas" }] as const).map((vAlign) => (
                <button
                  key={vAlign.id} type="button"
                  onClick={() => {
                    const nextPos = buildContentPosition(resolvedPos.horizontal, vAlign.id);
                    const deskCfg = (settings.heroDesktopConfig as Record<string, unknown> | undefined) || {};
                    const cleanedSlides = sectionType === "promo_carousel" ? clearPromoSlidePositionOverrides(settings.slides) : undefined;
                    onSettingsChange({
                      verticalAlignment: vAlign.id, contentPosition: nextPos,
                      ...(cleanedSlides ? { slides: cleanedSlides } : {}),
                      ...(isHero ? { textPosition9: nextPos, heroDesktopConfig: { ...deskCfg, textPosition9: nextPos } } : {}),
                    });
                  }}
                  className={`min-h-[36px] sm:h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${
                    resolvedPos.vertical === vAlign.id ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)] font-semibold" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
                  }`}
                >
                  {vAlign.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5 pt-3 border-t border-[var(--studio-border)]">
        <label className="text-[11.5px] font-semibold text-[var(--studio-black)] block">Bordure du bas de section</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {[{ id: "none", label: "Droite" }, { id: "wave", label: "Vague" }, { id: "slant", label: "En biais" }, { id: "curve", label: "Courbe" }].map((div) => (
            <button
              key={div.id} type="button" onClick={() => onStylesChange("divider", div.id)}
              className={`min-h-[36px] sm:h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${
                (styles.divider || "none") === div.id ? "border-[var(--studio-primary)] bg-[var(--studio-primary)] text-[var(--studio-white)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
              }`}
            >
              {div.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
