// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { CustomPageSection, CustomPageTheme, HeroBannerSettings } from "../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import {
  buildHeroModelSwitchPatch,
  computeHeroContrastDiagnostics,
} from "../components/Store/sections/hero/heroDiagnosticsHelper";
import {
  syncHeroSettingsFromStylesPatch,
  syncHeroStylesFromSettingsPatch,
} from "../pages/Seller/StoreBuilder/components/inspector/heroStyleSyncHelper";
import { resolveResponsiveSectionValues, type SectionResponsiveConfig } from "../components/Store/sections/responsiveInheritanceHelper";
import { SectionHeroBanner } from "../components/Store/sections/SectionHeroBanner";
import { SectionResponsiveTab } from "../pages/Seller/StoreBuilder/components/inspector/SectionResponsiveTab";
import { SectionStyleTab } from "../pages/Seller/StoreBuilder/components/inspector/SectionStyleTab";

function makeHeroSection(
  settings: Partial<HeroBannerSettings> & { responsive?: SectionResponsiveConfig },
  styles: CustomPageSection["styles"] = {}
): CustomPageSection<"hero_banner"> {
  return {
    id: "hero-audit-1",
    type: "hero_banner",
    title: "Bannière Principale",
    isVisible: true,
    order: 0,
    settings: {
      title: "Collection Monochrome",
      subtitle: "Pièces exclusives fabriquées avec soin",
      ctaText: "Découvrir",
      imageUrl: "https://example.com/hero.jpg",
      ...settings,
    } as HeroBannerSettings,
    styles,
  };
}

function mount(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(node); });
  return {
    container,
    rerender: (next: React.ReactElement) => { act(() => { root.render(next); }); },
    unmount: () => { act(() => { root.unmount(); }); container.remove(); },
  };
}

describe("Hero Banner Exhaustive Audit — Contrast, Sync, Responsive & All 5 Models", () => {
  const theme: CustomPageTheme = { ...DEFAULT_MODERN_THEME, titleFontSizePx: 18 };

  it("eliminates false 1.0:1 warning on cinema-full with photo + 40% dark veil and white fallback bg", () => {
    const diag = computeHeroContrastDiagnostics(
      { heroLayout: "cinema-full", imageUrl: "https://example.com/photo.jpg", bannerBgColor: "#FFFFFF", titleColor: "#FFFFFF", overlayEnabled: true, overlayOpacity: 40 },
      theme
    );
    expect(diag.warningMessage).toBeNull();
    expect(diag.level).toBe("HIGH");
    expect(diag.ratio).toBeGreaterThan(4.5);

    const badDark = computeHeroContrastDiagnostics(
      { heroLayout: "cinema-full", imageUrl: "https://example.com/photo.jpg", titleColor: "#0F172A", overlayEnabled: true, overlayColor: "#0A0C10", overlayOpacity: 50 },
      theme
    );
    expect(badDark.level).toBe("LOW");
    expect(badDark.suggestedPatch.titleColor).toBe("#FFFFFF");
  });

  it("evaluates atelier-collage textFrame card surface instead of raw photo", () => {
    const okDiag = computeHeroContrastDiagnostics(
      { heroLayout: "atelier-collage", imageUrl: "https://example.com/photo.jpg", titleColor: "#0F172A", textFrame: { enabled: true, bgColor: "#FFFFFF", opacity: 92 } },
      theme
    );
    expect(okDiag.warningMessage).toBeNull();

    const lowDiag = computeHeroContrastDiagnostics(
      { heroLayout: "atelier-collage", imageUrl: "https://example.com/photo.jpg", titleColor: "#FFFFFF", textFrame: { enabled: true, bgColor: "#FFFFFF", opacity: 92 } },
      theme
    );
    expect(lowDiag.level).toBe("LOW");
    expect(lowDiag.suggestedPatch.titleColor).toBe("#111827");
  });

  it("prevents invisible monochrome text on model switches while preserving custom brand colors", () => {
    const toSplit = buildHeroModelSwitchPatch(
      { heroLayout: "cinema-full", titleColor: "#FFFFFF", bannerBgColor: "#FFFFFF", borderRadiusPx: 0 },
      "cinema-full", "editorial-split", { containerMode: "contained", borderRadiusPx: 20 }, theme
    );
    expect(toSplit.titleColor).toBe(theme.secondaryColor);
    expect(toSplit.containerMode).toBe("contained");
    expect(toSplit.borderRadiusPx).toBe(20);

    const toCinemaCustom = buildHeroModelSwitchPatch(
      { heroLayout: "editorial-split", titleColor: "#8C4A27", overlayOpacity: 0 },
      "editorial-split", "cinema-full", { containerMode: "full", overlayOpacity: 35 }, theme
    );
    expect(toCinemaCustom.titleColor).toBeUndefined();
    expect(toCinemaCustom.overlayOpacity).toBe(35);
  });

  it("synchronizes ColorSchemePicker <-> Hero colors cleanly including cinema-full veil & reset", () => {
    const afterSoft = syncHeroSettingsFromStylesPatch(
      { heroLayout: "cinema-full", bannerBgGradient: "linear-gradient(red,blue)", useCornerColors: true },
      { colorScheme: "scheme_2", backgroundColor: "#F8FAFC", textColor: "#0F172A", buttonBgColor: "#2563EB", buttonTextColor: "#FFFFFF" }
    );
    expect(afterSoft.bannerBgColor).toBe("#F8FAFC");
    expect(afterSoft.titleColor).toBe("#0F172A");
    expect(afterSoft.bannerBgGradient).toBe("");
    expect(afterSoft.useCornerColors).toBe(false);
    expect(afterSoft.overlayColor).toBe("#F8FAFC");

    const stylesAfterPalette = syncHeroStylesFromSettingsPatch(
      { colorScheme: "scheme_2", textColor: "#0F172A" },
      { paletteId: "noir", bannerBgColor: "#09090B", titleColor: "#FFFFFF" }
    );
    expect(stylesAfterPalette.colorScheme).toBe("custom");
    expect(stylesAfterPalette.textColor).toBe("#FFFFFF");
    expect(stylesAfterPalette.headingColor).toBe("#FFFFFF");
  });

  it("resolves hero-aware defaults in 3. Appareils (not 18px) and syncs mobile overrides + 0px padding", () => {
    const section = makeHeroSection({ heroLayout: "cinema-full", titleSizeDesktop: "lg" }, { paddingY: 0 });
    const resolvedDesktop = resolveResponsiveSectionValues(section, theme, "desktop");
    expect(resolvedDesktop.titleFontSizePx).toBe(42);
    expect(resolvedDesktop.paddingY).toBe(0);

    const onSettingsChange = vi.fn();
    const view = mount(
      <SectionResponsiveTab
        section={section}
        settings={section.settings as unknown as Record<string, unknown>}
        styles={section.styles}
        theme={theme}
        onSettingsChange={onSettingsChange}
      />
    );
    expect(view.container.querySelector('[data-testid="resolved-title-size"]')?.textContent).toBe("42px");
    expect(view.container.querySelector('[data-testid="responsive-padding-y-slider"]')?.getAttribute("min")).toBe("0");

    act(() => { (view.container.querySelector('[data-testid="responsive-device-mobile"]') as HTMLButtonElement).click(); });
    const slider = view.container.querySelector('[data-testid="responsive-title-size-slider"]') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
      setter?.call(slider, "26");
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      slider.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const callArg = onSettingsChange.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect((callArg.heroMobileConfig as Record<string, unknown>).titleFontSizePx).toBe(26);
    expect(((callArg.responsive as Record<string, Record<string, unknown>>).mobile).titleFontSizePx).toBe(26);
    view.unmount();
  });

  it("renders all 5 hero models cleanly and verifies model-specific parameters", () => {
    const view = mount(
      <SectionHeroBanner
        section={makeHeroSection({ heroLayout: "cinema-full", ctaStyle: "outline", titleColor: "#FFFFFF", heightPx: 460, responsive: { mobile: { paddingY: 16 } } })}
        theme={theme} isEditable previewViewport="mobile"
      />
    );
    const cinemaEl = view.container.querySelector('[data-testid="hero-model-cinema-full"]') as HTMLElement;
    expect(cinemaEl.style.height).toBe("331px");
    const ctaEl = view.container.querySelector('[data-testid="hero-single-cta-btn"]') as HTMLElement;
    expect(ctaEl.style.color).toBe("rgb(255, 255, 255)");
    expect(ctaEl.getAttribute("data-puck-overlay-portal")).toBe("true");
    expect((view.container.querySelector('[data-testid="section-hero-banner-root"]') as HTMLElement).style.paddingTop).toBe("16px");

    view.rerender(<SectionHeroBanner section={makeHeroSection({ heroLayout: "editorial-split", imageUrl: "https://broken.invalid/1.jpg" })} theme={theme} />);
    const splitImg = view.container.querySelector('[data-testid="hero-pure-photo"]') as HTMLImageElement;
    act(() => { splitImg.dispatchEvent(new Event("error")); });
    expect(splitImg.src).toContain("data:image/svg+xml");
    view.rerender(<SectionHeroBanner section={makeHeroSection({ heroLayout: "editorial-split", imageUrl: "https://cdn.olmart.dz/valid.jpg" })} theme={theme} />);
    expect((view.container.querySelector('[data-testid="hero-pure-photo"]') as HTMLImageElement).src).toContain("cdn.olmart.dz/valid.jpg");

    view.rerender(<SectionHeroBanner section={makeHeroSection({ heroLayout: "arch-palace", archShape: "roman-arch", imageShadow: "none" })} theme={theme} />);
    expect(view.container.querySelector('[data-testid="hero-arch-shape-roman-arch"]')?.className).not.toContain("shadow-sm");

    view.rerender(<SectionHeroBanner section={makeHeroSection({ heroLayout: "atelier-collage", secondaryImageUrl: "https://example.com/2.jpg", textFrame: { placement: "docked-below" } })} theme={theme} />);
    expect(view.container.querySelector('[data-testid="hero-gallery-docked-caption"]')).not.toBeNull();
    expect(view.container.querySelector('[data-testid="hero-text-frame-card"]')).toBeNull();

    view.rerender(<SectionHeroBanner section={makeHeroSection({ heroLayout: "bento-hero", hideAllText: true, textPosition9: "center-left", secondaryImageUrl: "https://example.com/2.jpg" })} theme={theme} />);
    expect(view.container.querySelector('[data-testid="hero-diptych-pair"]')?.className).toContain("@3xl/store:col-span-12");

    view.rerender(<SectionHeroBanner section={makeHeroSection({ heroLayout: "bento-hero", hideAllText: false, textPosition9: "center", bannerBgColor: "#111", secondaryImageUrl: "https://example.com/2.jpg" })} theme={theme} />);
    expect((view.container.querySelector('[data-testid="hero-diptych-center-cartouche"]') as HTMLElement).style.backgroundColor).toContain("rgba(17, 17, 17");
    view.unmount();
  });

  it("mirrors hero settings colors into 2. Design SectionElementColorMatrix and highlights active Quick Style Preset", () => {
    const view = mount(
      <SectionStyleTab
        sectionType="hero_banner"
        styles={{ borderRadius: "md", shadow: "none" }}
        settings={{ titleColor: "#123456", overlayColor: "#090D16" }}
        theme={theme}
        onStylesChange={vi.fn()}
      />
    );
    expect(view.container.querySelector('[data-testid="section-style-preset-clean"]')?.className).toContain("bg-[var(--studio-primary)]");
    expect((view.container.querySelector('[data-testid="section-hex-headingColor"]') as HTMLInputElement).value).toBe("#123456");
    expect((view.container.querySelector('[data-testid="section-hex-overlayColor"]') as HTMLInputElement).value).toBe("#090D16");
    view.unmount();
  });
});
