import React from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import type { CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import {
  AMBIENT_LIGHTING_OPTIONS,
  CARD_MATERIAL_OPTIONS,
  SURFACE_TEXTURE_OPTIONS,
} from "../../constants/artisticAtmosphereOptions";
import { FrameShapeSelectorGrid } from "./FrameShapeSelectorGrid";

interface ThemeMaterialsAccordionProps {
  theme: CustomPageTheme;
  onUpdateTheme: (patch: Partial<CustomPageTheme>) => void;
}

export const ThemeMaterialsAccordion: React.FC<ThemeMaterialsAccordionProps> = ({
  theme,
  onUpdateTheme,
}) => {
  const activeTexture = theme.surfaceTexture || "none";
  const activeLighting = theme.ambientLighting || "natural";
  const activeMaterial = theme.cardMaterial || "solid-matte";
  const activeFrameShape = theme.frameShape || "soft-modern";

  return (
    <details
      data-testid="theme-materials-accordion"
      className="group rounded-xl border border-[var(--studio-border)] bg-[var(--studio-white)] overflow-hidden"
    >
      <summary className="px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer list-none hover:bg-[var(--studio-surface-hover)] transition-colors">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-[var(--studio-text)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
          <span>Matières, lumière &amp; cadres</span>
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-muted)] transition-transform group-open:rotate-180 shrink-0" />
      </summary>

      <div className="p-3.5 pt-2.5 space-y-3.5 border-t border-[var(--studio-border)]">
        <div className="space-y-1.5">
          <span className="text-[10.5px] font-semibold text-[var(--studio-muted)] uppercase tracking-wider block">
            Texture de fond (60%)
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {SURFACE_TEXTURE_OPTIONS.map((opt) => {
              const active = activeTexture === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`theme-texture-${opt.id}`}
                  onClick={() => onUpdateTheme({ surfaceTexture: opt.id })}
                  className={`min-h-[36px] p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)]"
                      : "border-[var(--studio-border)] bg-[var(--studio-white)] hover:border-[var(--studio-border-strong)]"
                  }`}
                >
                  <span className="block text-[11px] font-semibold text-[var(--studio-text)] leading-tight">
                    {opt.labelFr}
                  </span>
                  <span className="block text-[10px] text-[var(--studio-muted)] leading-tight mt-0.5">
                    {opt.sublabelFr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 pt-3 border-t border-[var(--studio-border)]">
          <span className="text-[10.5px] font-semibold text-[var(--studio-muted)] uppercase tracking-wider block">
            Éclairage scénographique
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {AMBIENT_LIGHTING_OPTIONS.map((opt) => {
              const active = activeLighting === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`theme-lighting-${opt.id}`}
                  onClick={() => onUpdateTheme({ ambientLighting: opt.id })}
                  className={`min-h-[34px] p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)]"
                      : "border-[var(--studio-border)] bg-[var(--studio-white)] hover:border-[var(--studio-border-strong)]"
                  }`}
                >
                  <span className="block text-[11px] font-medium text-[var(--studio-text)] leading-tight">
                    {opt.labelFr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 pt-3 border-t border-[var(--studio-border)]">
          <span className="text-[10.5px] font-semibold text-[var(--studio-muted)] uppercase tracking-wider block">
            Matière des cartes (30%)
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {CARD_MATERIAL_OPTIONS.map((opt) => {
              const active = activeMaterial === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`theme-material-${opt.id}`}
                  onClick={() => onUpdateTheme({ cardMaterial: opt.id })}
                  className={`min-h-[34px] p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)]"
                      : "border-[var(--studio-border)] bg-[var(--studio-white)] hover:border-[var(--studio-border-strong)]"
                  }`}
                >
                  <span className="block text-[10.5px] font-medium text-[var(--studio-text)] truncate">
                    {opt.labelFr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--studio-border)]">
          <FrameShapeSelectorGrid
            activeShape={activeFrameShape}
            onSelectShape={(shape) => onUpdateTheme({ frameShape: shape })}
            compact
            labelFr="Cadres & géométries"
          />
        </div>
      </div>
    </details>
  );
};
