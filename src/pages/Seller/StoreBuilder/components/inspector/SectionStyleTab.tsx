import React from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import {
  CustomPageSection,
  CustomPageSectionStyles,
  CustomPageTheme,
} from "../../../../../domains/seller/customPage.types";
import { ColorSchemePicker } from "./controls/ColorSchemePicker";
import { SectionElementColorMatrix } from "./controls/SectionElementColorMatrix";
import { SectionMaterialSubPanel } from "./controls/SectionMaterialSubPanel";
import { EditorialTypographyControlBox } from "./controls/EditorialTypographyControlBox";
import { SectionVisualEffectsSubPanel } from "./controls/SectionVisualEffectsSubPanel";
import { SectionMediaAndButtonSubPanel } from "./controls/SectionMediaAndButtonSubPanel";
import { buildSchemeCssTokenPatch } from "../../constants/unifiedThemePresets";
import { unwrapCssHexColor } from "../../../../../components/Store/sections/themeColorUtils";
import {
  detectActiveSurfaceScheme,
  hasHardcodedSectionColorOverrides,
} from "../../utils/sectionRhythmHelper";

interface SectionStyleTabProps {
  sectionId?: string;
  sectionType?: string;
  styles: CustomPageSectionStyles;
  settings?: Record<string, unknown>;
  theme?: CustomPageTheme;
  onStylesChange: (
    fieldOrPatch: keyof CustomPageSectionStyles | Partial<CustomPageSectionStyles>,
    value?: unknown
  ) => void;
  onSettingsChange?: (
    fieldOrPatch: string | Record<string, unknown>,
    value?: unknown
  ) => void;
  onSaveStep?: () => unknown | Promise<unknown>;
}

const IMAGE_SECTIONS = new Set<string>([
  "hero_banner", "promo_carousel", "featured_categories", "curated_collections",
  "new_arrivals", "featured_products", "best_sellers", "product_grid", "brand_story",
  "showcase_video", "lookbook_hotspots", "editorial_mosaic",
]);
const SURFACE_SCHEMES: ReadonlyArray<{ id: "inherit" | "light" | "sand" | "dark"; label: string }> = [
  { id: "inherit", label: "Thème" }, { id: "light", label: "Clair" },
  { id: "sand", label: "Sable" }, { id: "dark", label: "Sombre" },
];
const QUICK_STYLE_PRESETS: Array<{ id: string; label: string; styles: Partial<CustomPageSectionStyles>; heroPatch: Record<string, unknown> }> = [
  { id: "clean", label: "Épuré", styles: { borderRadius: "md", shadow: "none", shadowEnabled: false, cardShadow: "none", paddingY: "sm", usePerCornerRadius: false, useCornerColors: false }, heroPatch: { borderRadiusPx: 12, bannerShadow: "none", bannerShadowEnabled: false, usePerCornerRadius: false, useCornerColors: false } },
  { id: "editorial", label: "Éditorial", styles: { borderRadius: "sm", shadow: "sm", shadowEnabled: true, cardShadow: "sm", paddingY: "xl", usePerCornerRadius: false, useCornerColors: false }, heroPatch: { borderRadiusPx: 6, bannerShadow: "sm", bannerShadowEnabled: true, usePerCornerRadius: false, useCornerColors: false } },
  { id: "elevated", label: "Vitrine", styles: { borderRadius: "lg", shadow: "floating", shadowEnabled: true, cardShadow: "md", paddingY: "md", usePerCornerRadius: false, useCornerColors: false }, heroPatch: { borderRadiusPx: 16, bannerShadow: "floating", bannerShadowEnabled: true, usePerCornerRadius: false, useCornerColors: false } },
];
const RESET_STYLE_FIELDS: Partial<CustomPageSectionStyles> = {
  backgroundColor: undefined, textColor: undefined, headingColor: undefined, subtitleColor: undefined,
  kickerColor: undefined, cardBgColor: undefined, cardTextColor: undefined, cardBorderColor: undefined,
  priceColor: undefined, badgeBgColor: undefined, badgeTextColor: undefined, iconColor: undefined,
  overlayColor: undefined, dividerColor: undefined, sectionBorderColor: undefined, sectionBorderWidthPx: undefined,
  floatingCard: undefined, colorScheme: undefined, borderRadius: undefined, usePerCornerRadius: false,
  useCornerColors: false, shadow: undefined, shadowEnabled: undefined, shadowColor: undefined, cardShadow: undefined,
  imageFilterPreset: undefined, imageBrightness: undefined, imageContrast: undefined, imageSaturation: undefined,
  buttonStyle: undefined, buttonShadow: undefined, buttonBgColor: undefined, buttonTextColor: undefined,
  buttonBorderColor: undefined, surfaceTexture: undefined, cardMaterial: undefined, frameShape: undefined,
  letterSpacing: undefined, lineHeight: undefined,
};
const RESET_HERO_SETTINGS: Record<string, unknown> = {
  bannerBgColor: undefined, bannerBgGradient: undefined, bannerBorderColor: undefined, bannerBorderWidthPx: undefined,
  bannerFloating: false, overlayColor: undefined, titleColor: undefined, subtitleColor: undefined,
  badgeBgColor: undefined, badgeTextColor: undefined, ctaBgColor: undefined, ctaTextColor: undefined,
  ctaBorderColor: undefined, useCornerColors: false, bannerShadow: "none", bannerShadowEnabled: false,
  bannerShadowColor: undefined, usePerCornerRadius: false, paletteId: undefined,
};

export const SectionStyleTab: React.FC<SectionStyleTabProps> = ({
  sectionType, styles, settings, theme, onStylesChange, onSettingsChange,
}) => {
  const hasImages = !sectionType || IMAGE_SECTIONS.has(sectionType);
  const activeScheme = detectActiveSurfaceScheme(styles);
  const hasHexOverrides = hasHardcodedSectionColorOverrides({
    id: "", type: (sectionType || "featured_products") as CustomPageSection["type"],
    isVisible: true, order: 0, styles, settings: (settings || {}) as CustomPageSection["settings"],
  });

  const syncHeroAndStyles = (stylePatch: Partial<CustomPageSectionStyles>, heroPatch?: Record<string, unknown>) => {
    onStylesChange(stylePatch);
    if (sectionType === "hero_banner" && onSettingsChange && heroPatch) onSettingsChange(heroPatch);
  };

  const handleSelectSurfaceScheme = (schemeId: "inherit" | "light" | "sand" | "dark") => {
    const patch = buildSchemeCssTokenPatch(theme, schemeId);
    onStylesChange(patch);
    if (sectionType === "hero_banner" && onSettingsChange) {
      onSettingsChange({
        bannerBgColor: unwrapCssHexColor(patch.backgroundColor),
        titleColor: unwrapCssHexColor(patch.headingColor),
        subtitleColor: unwrapCssHexColor(patch.subtitleColor),
        ctaBgColor: unwrapCssHexColor(patch.buttonBgColor),
        ctaTextColor: unwrapCssHexColor(patch.buttonTextColor),
      });
    }
  };

  const handleResetSectionStyles = () => {
    onStylesChange(RESET_STYLE_FIELDS);
    if (onSettingsChange) {
      onSettingsChange({ sectionOpacity: 100, backgroundGradient: undefined, ...(sectionType === "hero_banner" ? RESET_HERO_SETTINGS : {}) });
    }
  };

  return (
    <div className="space-y-3.5 select-none" data-testid="section-style-tab">
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3" data-testid="section-essential-style">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-slate-900">Schéma de surface</span>
            {hasHexOverrides && (
              <button
                type="button"
                data-testid="section-revert-theme-link"
                onClick={handleResetSectionStyles}
                className="text-[10.5px] font-medium text-amber-800 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
              >
                Revenir au thème
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-slate-200/70" data-testid="section-surface-scheme-control">
            {SURFACE_SCHEMES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`section-surface-scheme-${opt.id}`}
                aria-pressed={activeScheme === opt.id}
                onClick={() => handleSelectSurfaceScheme(opt.id)}
                className={`py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeScheme === opt.id ? "bg-white text-slate-900 font-semibold shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5" data-testid="section-style-presets">
          <span className="block text-[11.5px] font-semibold text-slate-900">Style rapide &amp; densité</span>
          <div className="grid grid-cols-3 gap-1.5">
            {QUICK_STYLE_PRESETS.map((preset) => {
              const isPresetActive =
                styles.borderRadius === preset.styles.borderRadius &&
                (styles.shadow || "none") === (preset.styles.shadow || "none");
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`section-style-preset-${preset.id}`}
                  aria-pressed={isPresetActive}
                  onClick={() => syncHeroAndStyles(preset.styles, preset.heroPatch)}
                  className={`h-8 px-2 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isPresetActive
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white hover:border-slate-900 text-slate-700"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <details
        data-testid="section-style-advanced-details"
        className="group rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <summary className="px-3 py-2.5 text-[11.5px] font-semibold text-slate-800 flex items-center justify-between cursor-pointer list-none hover:bg-slate-50 transition-colors">
          <span>Personnalisation avancée</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="p-3 pt-2 space-y-3 border-t border-slate-100">
          <ColorSchemePicker
            styles={styles}
            theme={theme}
            onStylesChange={(fieldOrPatch, val) => {
              onStylesChange(fieldOrPatch, val);
              if (sectionType === "hero_banner" && onSettingsChange && typeof fieldOrPatch === "string") {
                if (fieldOrPatch === "backgroundColor" && typeof val === "string") onSettingsChange("bannerBgColor", unwrapCssHexColor(val));
                else if (fieldOrPatch === "textColor" && typeof val === "string") onSettingsChange("titleColor", unwrapCssHexColor(val));
              }
            }}
          />
          <SectionElementColorMatrix
            sectionType={sectionType} styles={styles} settings={settings} theme={theme}
            onStylesChange={onStylesChange} onSettingsChange={onSettingsChange}
          />
          <SectionVisualEffectsSubPanel
            sectionType={sectionType} activeStep="all" showImageFilters={false}
            styles={styles} theme={theme} onStylesChange={onStylesChange} onSettingsChange={onSettingsChange}
          />
          {hasImages && (
            <SectionMediaAndButtonSubPanel
              activeStep={3} hasImages={true} hasButtons={false} styles={styles} theme={theme}
              syncHeroAndStyles={syncHeroAndStyles}
            />
          )}
          <SectionMaterialSubPanel sectionType={sectionType} styles={styles} theme={theme} onStylesChange={onStylesChange} />
          <EditorialTypographyControlBox
            letterSpacing={styles.letterSpacing ?? theme?.letterSpacing ?? 0}
            lineHeight={styles.lineHeight ?? theme?.lineHeight ?? 1.15}
            headingAccentStyle={styles.headingAccentStyle || theme?.headingAccentStyle || "accent-color"}
            headingUnderlineStyle={styles.headingUnderlineStyle || theme?.headingUnderlineStyle || "hairline"}
            accentColor={styles.kickerColor || theme?.accentColor || theme?.primaryColor}
            onChange={(patch) => onStylesChange(patch)}
          />
        </div>
      </details>

      <button
        type="button"
        data-testid="reset-section-styles-btn"
        onClick={handleResetSectionStyles}
        className="w-full h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Hériter du Thème Global</span>
      </button>
    </div>
  );
};
