// @vitest-environment jsdom
import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { SectionHeroBanner } from "../../components/Store/sections/SectionHeroBanner";
import { CustomPageSection, CustomPageSectionStyles, HeroBannerSettings } from "../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { buildSmartHeroFromCatalog } from "../../pages/Seller/StoreBuilder/constants/heroBannerModels";
import { buildSectionColorGroups } from "../../pages/Seller/StoreBuilder/components/inspector/controls/sectionColorSlotsConfig";
import {
  mergeHeroSettingsPatch,
  syncHeroStylesFromSettingsPatch,
} from "../../pages/Seller/StoreBuilder/components/inspector/heroStyleSyncHelper";
import { HeroCtaStep4Panel } from "../../pages/Seller/StoreBuilder/components/inspector/hero/HeroCtaStep4Panel";
import { resolveHeroDeviceProfile } from "../../components/Store/sections/hero/heroResponsiveHelper";
import { Product } from "../../domains/product/product.types";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mount(node: React.ReactElement): {
  container: HTMLDivElement;
  rerender: (next: React.ReactElement) => void;
  unmount: () => void;
} {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root | null = null;
  act(() => {
    root = createRoot(container);
    root.render(node);
  });
  return {
    container,
    rerender: (next) => {
      act(() => {
        root?.render(next);
      });
    },
    unmount: () => {
      act(() => {
        root?.unmount();
      });
      container.remove();
    },
  };
}

function makeHeroSection(
  settings: Partial<HeroBannerSettings>,
  styles: CustomPageSectionStyles = {}
): CustomPageSection<"hero_banner"> {
  return {
    id: "hero-audit-1",
    type: "hero_banner",
    title: "Collection *Atelier* {2026}",
    isVisible: true,
    order: 0,
    styles,
    settings: {
      title: "Collection *Atelier* {2026}",
      subtitle: "Pièces choisies avec soin",
      ctaText: "Découvrir",
      imageUrl: "https://example.com/hero-1.jpg",
      ...settings,
    },
  };
}

describe("Audit complet des règles pour les 5 designs de bannière", () => {
  it("Modèle 1 (cinema-full) : le voile localisé (text-only) par défaut est bien appliqué et non écrasé par textFrame", () => {
    const section = makeHeroSection({
      heroLayout: "cinema-full",
      overlayOpacity: 40,
    });
    const view = mount(<SectionHeroBanner section={section} theme={DEFAULT_MODERN_THEME} previewViewport="desktop" />);
    const localized = view.container.querySelector('[data-testid="cinematic-localized-veil"]') as HTMLElement;
    expect(localized.style.background).toContain("gradient");
    expect(localized.style.padding).toBe("20px 24px");
    view.unmount();
  });

  it("Modèle 1 (cinema-full) : la forme du bouton par défaut dans l'inspecteur correspond à pill (Arrondi)", () => {
    const settings: HeroBannerSettings = { heroLayout: "cinema-full", title: "Titre", ctaText: "Découvrir" };
    const profile = resolveHeroDeviceProfile(settings, "desktop");
    const view = mount(
      <HeroCtaStep4Panel
        activeModel="cinema-full"
        deviceTab="desktop"
        profile={profile}
        settings={settings as unknown as Record<string, unknown>}
        products={[]}
        storeTheme={DEFAULT_MODERN_THEME}
        inputClass="w-full"
        onSettingsChange={vi.fn()}
        onDeviceConfigChange={vi.fn()}
      />
    );
    expect(view.container.querySelector('[data-testid="hero-cta-shape-pill"]')?.className).toContain("bg-[var(--studio-primary)]");
    view.unmount();
  });

  it("Modèle 2 (editorial-split) : innerPaddingPx = 16px s'applique sans zone morte (plancher 16px)", () => {
    const section = makeHeroSection({ heroLayout: "editorial-split", innerPaddingPx: 16 });
    const view = mount(<SectionHeroBanner section={section} theme={DEFAULT_MODERN_THEME} previewViewport="desktop" />);
    const textCol = view.container.querySelector('[data-testid="hero-minimal-text-cluster"]')?.parentElement as HTMLElement;
    expect(textCol.style.padding).toBe("16px");
    view.unmount();
  });

  it("Modèle 3 (arch-palace) : bordure de découpe adaptée au thème sombre et innerPaddingPx = 16px honoré", () => {
    const section = makeHeroSection({
      heroLayout: "arch-palace",
      archShape: "roman-arch",
      bannerBgColor: "#121214",
      innerPaddingPx: 16,
    });
    const view = mount(<SectionHeroBanner section={section} theme={DEFAULT_MODERN_THEME} previewViewport="desktop" />);
    expect((view.container.querySelector('[data-testid="hero-model-arch-palace"]') as HTMLElement).style.padding).toBe("16px");
    expect(view.container.querySelector('[data-testid="hero-arch-shape-roman-arch"]')?.className).toContain("border-white/15");
    view.unmount();
  });

  it("Modèle 4 (atelier-collage) : textFrame explicite fonctionne en mode docké et diptychGapPx = 40px s'applique", () => {
    const section = makeHeroSection({
      heroLayout: "atelier-collage",
      secondaryImageUrl: "https://example.com/hero-2.jpg",
      diptychGapPx: 40,
      textFrame: { placement: "docked-below", bgColor: "#101828", opacity: 90 },
    });
    const view = mount(<SectionHeroBanner section={section} theme={DEFAULT_MODERN_THEME} previewViewport="desktop" />);
    const docked = view.container.querySelector('[data-testid="hero-gallery-docked-caption"]') as HTMLElement;
    expect(docked.querySelector('[data-testid="hero-text-frame-card"]')).toBeTruthy();
    expect((view.container.querySelector('[data-testid="hero-gallery-secondary-column"]') as HTMLElement).style.gap).toBe("40px");
    view.unmount();
  });

  it("Modèle 5 (bento-hero) : cartouche central personnalisable via textFrame et mobileStackOrder respecté sur mobile", () => {
    const sectionTextFirst = makeHeroSection({
      heroLayout: "bento-hero",
      secondaryImageUrl: "https://example.com/hero-2.jpg",
      textPosition9: "center",
      mobileStackOrder: "text-first",
      textFrame: { enabled: true, bgColor: "#111827", opacity: 85, borderRadiusPx: 28 },
    });
    const view = mount(<SectionHeroBanner section={sectionTextFirst} theme={DEFAULT_MODERN_THEME} previewViewport="mobile" />);
    expect(view.container.querySelector('[data-testid="hero-diptych-center-wrapper"]')?.className).toContain("order-first");
    expect((view.container.querySelector('[data-testid="hero-diptych-center-cartouche"]') as HTMLElement).style.borderRadius).toBe("28px");

    const sectionImgFirst = makeHeroSection({
      heroLayout: "bento-hero",
      secondaryImageUrl: "https://example.com/hero-2.jpg",
      textPosition9: "center",
      mobileStackOrder: "image-first",
    });
    view.rerender(<SectionHeroBanner section={sectionImgFirst} theme={DEFAULT_MODERN_THEME} previewViewport="mobile" />);
    expect(view.container.querySelector('[data-testid="hero-diptych-center-wrapper"]')?.className).toContain("order-last");
    view.unmount();
  });

  it("Tous modèles : styles.lineHeight, styles.letterSpacing et styles.kickerColor de l'onglet Design s'appliquent", () => {
    const section = makeHeroSection(
      { heroLayout: "editorial-split" },
      { lineHeight: 1.35, letterSpacing: 0.08, kickerColor: "#E11D48" }
    );
    const view = mount(<SectionHeroBanner section={section} theme={DEFAULT_MODERN_THEME} previewViewport="desktop" />);
    const h1 = view.container.querySelector("h1") as HTMLElement;
    expect(h1.style.lineHeight).toBe("1.35");
    expect(h1.style.letterSpacing).toBe("0.08em");
    expect(view.container.innerHTML).toContain("rgb(225, 29, 72)");
    view.unmount();
  });

  it("Matrice couleurs Onglet Design : masque overlayColor, badges et iconColor selon les capacités du modèle", () => {
    const keysFor = (heroLayout: HeroBannerSettings["heroLayout"]): string[] =>
      buildSectionColorGroups("hero_banner", DEFAULT_MODERN_THEME, { heroLayout }).flatMap((g) => g.items.map((i) => i.key));

    expect(keysFor("cinema-full")).toContain("overlayColor");
    expect(keysFor("cinema-full")).not.toContain("badgeBgColor");
    expect(keysFor("cinema-full")).not.toContain("iconColor");

    expect(keysFor("editorial-split")).not.toContain("overlayColor");
    expect(keysFor("editorial-split")).toContain("badgeBgColor");
    expect(keysFor("editorial-split")).not.toContain("iconColor");

    expect(keysFor("atelier-collage")).toContain("overlayColor");
    expect(keysFor("atelier-collage")).toContain("badgeBgColor");
  });

  it("Synchronisation cross-tab : borderRadiusPx racine met à jour heroDesktopConfig et paddingX=0 est réinitialisé en sortie de Plein bord", () => {
    const merged = mergeHeroSettingsPatch(
      { heroLayout: "cinema-full", borderRadiusPx: 0, heroDesktopConfig: { heightPx: 500, borderRadiusPx: 0 } },
      { borderRadiusPx: 24, bannerFloating: true }
    );
    expect((merged.heroDesktopConfig as Record<string, unknown>).borderRadiusPx).toBe(24);

    const syncedStyles = syncHeroStylesFromSettingsPatch(
      { containerWidth: "full", paddingX: 0 },
      { containerMode: "contained" }
    );
    expect(syncedStyles.containerWidth).toBe("contained");
    expect(syncedStyles.paddingX).toBeUndefined();
  });

  it("Synchronisation catalogue : réactive overlayEnabled sur cinema-full et peuple tertiaryImageUrl si 3 produits actifs", () => {
    const mockProducts = [1, 2, 3].map((n) => ({
      id: `p-${n}`,
      name: `Produit ${n}`,
      price: 2500 * n,
      stock: 5,
      status: "active",
      isActive: true,
      images: [`https://example.com/p-${n}.jpg`],
    })) as unknown as Product[];

    const cinemaPatch = buildSmartHeroFromCatalog(mockProducts, "mode", undefined, "cinema-full");
    expect(cinemaPatch.overlayEnabled).toBe(true);
    expect(cinemaPatch.tertiaryImageUrl).toBe("https://example.com/p-3.jpg");
  });

  it("Modèle 5 (bento-hero) : l'inspecteur Étape 4 expose HeroTextFrameControls et le bouton Effacer reste atomique", () => {
    const onDeviceConfigChange = vi.fn();
    const onSettingsChange = vi.fn();
    const settings: HeroBannerSettings = { heroLayout: "bento-hero", textPosition9: "center", title: "Titre *Gras*" };
    const profile = resolveHeroDeviceProfile(settings, "desktop");
    const view = mount(
      <HeroCtaStep4Panel
        activeModel="bento-hero"
        deviceTab="desktop"
        profile={profile}
        settings={settings as unknown as Record<string, unknown>}
        products={[]}
        storeTheme={DEFAULT_MODERN_THEME}
        inputClass="w-full"
        onSettingsChange={onSettingsChange}
        onDeviceConfigChange={onDeviceConfigChange}
      />
    );
    expect(view.container.querySelector('[data-testid="hero-text-frame-panel"]')).toBeTruthy();
    const clearBtn = view.container.querySelector('[data-testid="hero-word-clear-btn"]') as HTMLButtonElement;
    act(() => {
      clearBtn.click();
    });
    expect(onDeviceConfigChange).toHaveBeenCalledTimes(1);
    expect(onSettingsChange).not.toHaveBeenCalled();
    view.unmount();
  });
});
