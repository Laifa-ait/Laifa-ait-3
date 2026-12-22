import React from "react";
import { HeroArchitecturalStyleProps, HeroMinimalTextBlock } from "./HeroMinimalTextAndGuides";
import { resolveThemeSchemeTokens, type ThemeColorSchemeId } from "../../../../pages/Seller/StoreBuilder/constants/lockedThemePresets";

function resolveSemanticMinHeight(size: string | undefined, isMobile: boolean): string {
  if (size === "sm") return isMobile ? "240px" : "300px";
  if (size === "lg") return isMobile ? "380px" : "520px";
  return isMobile ? "300px" : "400px";
}

function resolveHeroSchemeId(raw: unknown): ThemeColorSchemeId {
  if (raw === "dark" || raw === "sand" || raw === "light") return raw;
  return "light";
}

/**
 * Variante éditoriale "Minimal typographique" : zéro cadre imbriqué,
 * respiration généreuse, typographie Serif monochrome et bouton unique.
 */
export const HeroMinimal: React.FC<HeroArchitecturalStyleProps> = ({
  settings,
  sectionStyles,
  theme,
  profile,
  isEditable,
  activeSubElement,
  isSubSelected,
  selectSub,
  getSubRing,
  handleTextPatch,
}) => {
  const isMobile = profile.viewport === "mobile";
  const schemeId = resolveHeroSchemeId((settings as unknown as Record<string, unknown>).colorScheme);
  const scheme = resolveThemeSchemeTokens(theme, schemeId);
  const minHeight = resolveSemanticMinHeight(settings.bannerHeight, isMobile);

  return (
    <div
      data-testid="hero-model-minimal"
      data-hero-style="HeroMinimal"
      data-scheme={schemeId}
      className="w-full flex items-center justify-center border-b px-6 sm:px-10 py-14 sm:py-20 transition-colors"
      style={{
        minHeight,
        backgroundColor: scheme.bg,
        color: scheme.ink,
        borderColor: scheme.border,
      }}
    >
      <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center">
        <HeroMinimalTextBlock
          settings={{
            ...settings,
            textAlignment: "center",
            showSecondaryCta: false,
          }}
          sectionStyles={sectionStyles}
          theme={theme}
          profile={{
            ...profile,
            textAlign: "center",
            textBoxMaxWidth: 620,
          }}
          defaultTitleColor={scheme.ink}
          defaultSubtitleColor={scheme.muted}
          defaultCtaBg={schemeId === "dark" ? scheme.ink : theme.buttonColor || scheme.accent}
          defaultCtaText={schemeId === "dark" ? scheme.bg : theme.buttonTextColor || scheme.accentText}
          isEditable={isEditable}
          activeSubElement={activeSubElement}
          isSubSelected={isSubSelected}
          selectSub={selectSub}
          getSubRing={getSubRing}
          handleTextPatch={handleTextPatch}
        />
      </div>
    </div>
  );
};
