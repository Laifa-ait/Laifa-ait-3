import React from "react";
import { Box, Layers, RotateCcw } from "lucide-react";
import {
  CustomPageSectionStyles,
  CustomPageTheme,
  HeroShadowToken,
} from "../../../../../../domains/seller/customPage.types";
import { SectionMediaAndButtonSubPanel } from "./SectionMediaAndButtonSubPanel";

interface SectionVisualEffectsSubPanelProps {
  sectionType?: string;
  activeStep?: "all" | 1 | 2 | 3 | 4;
  showImageFilters?: boolean;
  styles: CustomPageSectionStyles;
  theme?: CustomPageTheme;
  onStylesChange: (
    fieldOrPatch: keyof CustomPageSectionStyles | Partial<CustomPageSectionStyles>,
    value?: unknown
  ) => void;
  onSettingsChange?: (
    fieldOrPatch: string | Record<string, unknown>,
    value?: unknown
  ) => void;
}

const IMAGE_SECTIONS = new Set<string>(["hero_banner", "promo_carousel", "featured_categories", "curated_collections", "new_arrivals", "featured_products", "best_sellers", "product_grid", "brand_story", "showcase_video", "lookbook_hotspots", "editorial_mosaic"]);
const CARD_SECTIONS = new Set<string>(["featured_categories", "curated_collections", "new_arrivals", "featured_products", "best_sellers", "product_grid", "lookbook_hotspots", "editorial_mosaic", "verified_reviews", "delivery_info", "return_policy", "faq_accordion"]);
const BUTTON_SECTIONS = new Set<string>(["hero_banner", "promo_carousel", "curated_collections", "new_arrivals", "featured_products", "best_sellers", "product_grid", "brand_story", "showcase_video", "lookbook_hotspots"]);
const RADIUS_TO_PX: Record<"none" | "sm" | "md" | "lg", number> = { none: 0, sm: 12, md: 24, lg: 40 };

export const SectionVisualEffectsSubPanel: React.FC<SectionVisualEffectsSubPanelProps> = ({
  sectionType,
  activeStep = "all",
  showImageFilters = true,
  styles,
  theme,
  onStylesChange,
  onSettingsChange,
}) => {
  const hasImages = showImageFilters && (!sectionType || IMAGE_SECTIONS.has(sectionType));
  const hasCards = !sectionType || CARD_SECTIONS.has(sectionType);
  const hasButtons = !sectionType || BUTTON_SECTIONS.has(sectionType);
  const currentRadius = styles.borderRadius || "md";
  const activeShadow = styles.shadow || "none";
  const isShadowOn = styles.shadowEnabled !== false && activeShadow !== "none";
  const shadowColorHex = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(styles.shadowColor || "")
    ? (styles.shadowColor as string)
    : "#0F172A";

  const syncHeroAndStyles = (
    stylePatch: Partial<CustomPageSectionStyles>,
    heroPatch?: Record<string, unknown>
  ) => {
    onStylesChange(stylePatch);
    if (sectionType === "hero_banner" && onSettingsChange && heroPatch) {
      onSettingsChange(heroPatch);
    }
  };

  return (
    <div className="space-y-3">
      {(activeStep === "all" || activeStep === 2) && (
        <div
          className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5"
          data-testid="section-corners-shadows-box"
        >
          <label className="text-[11.5px] font-semibold text-slate-900 flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-slate-500" />
            <span>Arrondi des coins</span>
          </label>

          <div className="grid grid-cols-4 gap-1.5">
            {([
              { id: "none", label: "Carrés" },
              { id: "sm", label: "Légers" },
              { id: "md", label: "Arrondis" },
              { id: "lg", label: "Très ronds" },
            ] as const).map((r) => (
              <button
                key={r.id}
                type="button"
                data-testid={`section-radius-btn-${r.id}`}
                onClick={() =>
                  syncHeroAndStyles(
                    { borderRadius: r.id, usePerCornerRadius: false },
                    { borderRadiusPx: RADIUS_TO_PX[r.id], usePerCornerRadius: false }
                  )
                }
                className={`h-8 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                  currentRadius === r.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2.5 border-t border-[var(--studio-border)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--studio-text)] flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" /> Ombre autour du bloc
              </span>
              <button
                type="button"
                aria-pressed={isShadowOn}
                data-testid="section-shadow-enabled-toggle"
                onClick={() => {
                  if (isShadowOn) {
                    syncHeroAndStyles({ shadowEnabled: false, shadow: "none" }, { bannerShadowEnabled: false, bannerShadow: "none" });
                  } else {
                    const nextTok = activeShadow !== "none" ? activeShadow : "floating";
                    syncHeroAndStyles({ shadowEnabled: true, shadow: nextTok }, { bannerShadowEnabled: true, bannerShadow: nextTok });
                  }
                }}
                className={`min-h-[32px] px-2.5 rounded-md text-[10.5px] font-semibold border cursor-pointer ${
                  isShadowOn ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface)] text-[var(--studio-text-secondary)] border-[var(--studio-border)] hover:bg-[var(--studio-hover)]"
                }`}
              >
                {isShadowOn ? "Activée" : "Désactivée"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Intensité de l'ombre"
                data-testid="section-shadow-select"
                value={isShadowOn ? activeShadow : "none"}
                onChange={(e) => {
                  const v = e.target.value as HeroShadowToken;
                  const on = v !== "none";
                  syncHeroAndStyles({ shadow: v, shadowEnabled: on }, { bannerShadow: v, bannerShadowEnabled: on });
                }}
                className="h-9 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 text-[11px] font-medium text-[var(--studio-text)] focus:border-[var(--studio-primary)] focus:outline-none"
              >
                <option value="none">Aucune</option>
                <option value="sm">Légère</option>
                <option value="md">Moyenne</option>
                <option value="lg">Forte</option>
                <option value="floating">Flottante</option>
                <option value="glow">Lumineuse</option>
                <option value="brutal">Nette</option>
              </select>

              <div className="h-9 px-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-medium text-[var(--studio-text-secondary)] truncate">Couleur</span>
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="color"
                    aria-label="Couleur de l'ombre"
                    data-testid="section-shadow-color-input"
                    value={shadowColorHex}
                    onChange={(e) => {
                      const nextShadow = isShadowOn ? activeShadow : "md";
                      syncHeroAndStyles(
                        { shadowColor: e.target.value, shadowEnabled: true, shadow: nextShadow },
                        { bannerShadowColor: e.target.value, bannerShadowEnabled: true, bannerShadow: nextShadow }
                      );
                    }}
                    className="w-6 h-6 rounded cursor-pointer bg-transparent"
                  />
                  {styles.shadowColor && (
                    <button
                      type="button"
                      aria-label="Réinitialiser la couleur d'ombre"
                      title="Réinitialiser la couleur d'ombre"
                      onClick={() => syncHeroAndStyles({ shadowColor: undefined }, { bannerShadowColor: undefined })}
                      className="p-1 text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {hasCards && (
              <label className="block space-y-1 text-[10.5px] font-medium text-[var(--studio-text)] pt-1">
                <span>Ombre des cartes</span>
                <select
                  data-testid="section-card-shadow-select"
                  value={styles.cardShadow || "none"}
                  onChange={(e) => onStylesChange("cardShadow", e.target.value as HeroShadowToken)}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  <option value="none">Aucune</option>
                  <option value="sm">Légère</option>
                  <option value="md">Moyenne</option>
                  <option value="lg">Forte</option>
                  <option value="floating">Flottante</option>
                  <option value="brutal">Nette</option>
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      <SectionMediaAndButtonSubPanel
        activeStep={activeStep}
        hasImages={hasImages}
        hasButtons={hasButtons}
        styles={styles}
        theme={theme}
        syncHeroAndStyles={syncHeroAndStyles}
      />
    </div>
  );
};
