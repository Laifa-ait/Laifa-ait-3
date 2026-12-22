import React from "react";
import { ChevronDown, RotateCcw, Sparkles } from "lucide-react";
import {
  CustomPageSectionStyles,
  CustomPageTheme,
} from "../../../../../domains/seller/customPage.types";
import { ColorSchemePicker } from "./controls/ColorSchemePicker";
import { SectionElementColorMatrix } from "./controls/SectionElementColorMatrix";
import { SectionMaterialSubPanel } from "./controls/SectionMaterialSubPanel";
import { EditorialTypographyControlBox } from "./controls/EditorialTypographyControlBox";
import { SectionVisualEffectsSubPanel } from "./controls/SectionVisualEffectsSubPanel";
import { SectionMediaAndButtonSubPanel } from "./controls/SectionMediaAndButtonSubPanel";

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
  "new_arrivals", "featured_products", "best_sellers", "product_grid", "brand_story", "showcase_video", "lookbook_hotspots", "editorial_mosaic",
]);

interface QuickStylePreset {
  id: string;
  label: string;
  styles: Partial<CustomPageSectionStyles>;
  heroPatch?: Record<string, unknown>;
}

const QUICK_STYLE_PRESETS: QuickStylePreset[] = [
  {
    id: "clean",
    label: "Épuré",
    styles: { borderRadius: "md", shadow: "none", shadowEnabled: false, cardShadow: "none", usePerCornerRadius: false, useCornerColors: false },
    heroPatch: { borderRadiusPx: 24, bannerShadow: "none", bannerShadowEnabled: false, usePerCornerRadius: false, useCornerColors: false },
  },
  {
    id: "editorial",
    label: "Éditorial",
    styles: { borderRadius: "sm", shadow: "sm", shadowEnabled: true, cardShadow: "sm", usePerCornerRadius: false, useCornerColors: false },
    heroPatch: { borderRadiusPx: 12, bannerShadow: "sm", bannerShadowEnabled: true, usePerCornerRadius: false, useCornerColors: false },
  },
  {
    id: "elevated",
    label: "Vitrine Luxe",
    styles: { borderRadius: "lg", shadow: "floating", shadowEnabled: true, cardShadow: "md", usePerCornerRadius: false, useCornerColors: false },
    heroPatch: { borderRadiusPx: 40, bannerShadow: "floating", bannerShadowEnabled: true, usePerCornerRadius: false, useCornerColors: false },
  },
];

export const SectionStyleTab: React.FC<SectionStyleTabProps> = ({
  sectionType,
  styles,
  settings,
  theme,
  onStylesChange,
  onSettingsChange,
}) => {
  const hasImages = !sectionType || IMAGE_SECTIONS.has(sectionType);

  const syncHeroAndStyles = (
    stylePatch: Partial<CustomPageSectionStyles>,
    heroPatch?: Record<string, unknown>
  ) => {
    onStylesChange(stylePatch);
    if (sectionType === "hero_banner" && onSettingsChange && heroPatch) {
      onSettingsChange(heroPatch);
    }
  };

  const handleResetSectionStyles = () => {
    onStylesChange({
      backgroundColor: undefined, textColor: undefined, headingColor: undefined,
      subtitleColor: undefined, kickerColor: undefined, cardBgColor: undefined,
      cardTextColor: undefined, cardBorderColor: undefined, priceColor: undefined,
      badgeBgColor: undefined, badgeTextColor: undefined, iconColor: undefined,
      overlayColor: undefined, dividerColor: undefined, sectionBorderColor: undefined,
      sectionBorderWidthPx: undefined, floatingCard: undefined,
      colorScheme: undefined, borderRadius: undefined, usePerCornerRadius: false,
      useCornerColors: false, shadow: undefined, shadowEnabled: undefined, shadowColor: undefined,
      cardShadow: undefined, imageFilterPreset: undefined, imageBrightness: undefined,
      imageContrast: undefined, imageSaturation: undefined, buttonStyle: undefined,
      buttonShadow: undefined, buttonBgColor: undefined, buttonTextColor: undefined,
      buttonBorderColor: undefined, surfaceTexture: undefined, cardMaterial: undefined,
      frameShape: undefined, letterSpacing: undefined, lineHeight: undefined,
    });
    if (onSettingsChange) {
      onSettingsChange({
        sectionOpacity: 100,
        backgroundGradient: undefined,
        ...(sectionType === "hero_banner"
          ? {
              bannerBgColor: undefined, bannerBgGradient: undefined, bannerBorderColor: undefined,
              bannerBorderWidthPx: undefined, bannerFloating: false, overlayColor: undefined,
              titleColor: undefined, subtitleColor: undefined, badgeBgColor: undefined,
              badgeTextColor: undefined, ctaBgColor: undefined, ctaTextColor: undefined,
              ctaBorderColor: undefined, useCornerColors: false, bannerShadow: "none",
              bannerShadowEnabled: false, bannerShadowColor: undefined, usePerCornerRadius: false,
              paletteId: undefined,
            }
          : {}),
      });
    }
  };

  return (
    <div className="space-y-3.5 select-none" data-testid="section-style-tab">
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2" data-testid="section-style-presets">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-slate-600" />
            <span>Style rapide de la section</span>
          </span>
        </div>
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

      <ColorSchemePicker
        styles={styles}
        theme={theme}
        onStylesChange={(fieldOrPatch, val) => {
          onStylesChange(fieldOrPatch, val);
          if (sectionType === "hero_banner" && onSettingsChange && typeof fieldOrPatch === "string") {
            if (fieldOrPatch === "backgroundColor" && typeof val === "string") {
              onSettingsChange("bannerBgColor", val);
            } else if (fieldOrPatch === "textColor" && typeof val === "string") {
              onSettingsChange("titleColor", val);
            }
          }
        }}
      />

      <SectionElementColorMatrix
        sectionType={sectionType}
        styles={styles}
        settings={settings}
        theme={theme}
        onStylesChange={onStylesChange}
        onSettingsChange={onSettingsChange}
      />

      <SectionVisualEffectsSubPanel
        sectionType={sectionType}
        activeStep="all"
        showImageFilters={false}
        styles={styles}
        theme={theme}
        onStylesChange={onStylesChange}
        onSettingsChange={onSettingsChange}
      />

      <details
        data-testid="section-style-advanced-details"
        className="group rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <summary className="px-3 py-2.5 text-[11.5px] font-semibold text-slate-800 flex items-center justify-between cursor-pointer list-none hover:bg-slate-50 transition-colors">
          <span>Options avancées (Photos, Matières, Typo)</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="p-3 pt-1 space-y-3 border-t border-slate-100">
          {hasImages && (
            <SectionMediaAndButtonSubPanel
              activeStep={3}
              hasImages={true}
              hasButtons={false}
              styles={styles}
              theme={theme}
              syncHeroAndStyles={syncHeroAndStyles}
            />
          )}
          <SectionMaterialSubPanel
            sectionType={sectionType}
            styles={styles}
            theme={theme}
            onStylesChange={onStylesChange}
          />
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
