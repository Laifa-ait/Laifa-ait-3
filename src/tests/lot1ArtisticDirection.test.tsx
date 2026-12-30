/**
 * @vitest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditorialHeading } from "../components/Store/EditorialHeading";
import { StoreCustomHeaderBar } from "../components/Store/StoreCustomHeaderBar";
import { SectionHeroBanner } from "../components/Store/sections/SectionHeroBanner";
import { SectionProductItemCard } from "../components/Store/sections/SectionProductItemCard";
import {
  buildStoreThemeCssVariables,
  extractGoogleFontFamilies,
  resolveThemeDataAttributes,
} from "../components/Store/useStoreFontLoader";
import { LOCKED_THEME_PRESETS } from "../pages/Seller/StoreBuilder/constants/lockedThemePresets";
import { FASHION_STARTER_PRODUCTS } from "../pages/Seller/StoreBuilder/constants/fashionStarterAssets";
import { HeroStep1ShapePanel } from "../pages/Seller/StoreBuilder/components/inspector/hero/HeroStep1ShapePanel";
import { resolveHeroDeviceProfile } from "../components/Store/sections/hero/heroResponsiveHelper";
import type { HeroBannerSettings } from "../domains/seller/customPage.types";

describe("Studio Olmart — Lot 1 (Choc Visuel & Direction Artistique)", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("expose les 4 presets verrouillés (60/30/10), data-theme/data-scheme et les polices Google requises", () => {
    expect(LOCKED_THEME_PRESETS.map((p) => p.id)).toEqual([
      "atelier_couture",
      "maison_luxe",
      "studio_moderne",
      "conversion_pro",
    ]);

    for (const preset of LOCKED_THEME_PRESETS) {
      const attrs = resolveThemeDataAttributes(preset.theme);
      expect(attrs["data-theme"]).toBe(preset.id);
      expect(attrs["data-scheme"]).toBe("light");

      const darkAttrs = resolveThemeDataAttributes(preset.theme, true);
      expect(darkAttrs["data-scheme"]).toBe("dark");

      const vars = buildStoreThemeCssVariables(preset.theme);
      expect(vars["--store-bg-60"]).toBe(preset.theme.canvasColor);
      expect(vars["--store-accent-10"]).toBe(preset.theme.accentColor);
      expect(vars["--store-scheme-dark-bg"]).toBe(preset.schemes.dark.bg);

      const loadedFonts = extractGoogleFontFamilies(preset.theme);
      expect(loadedFonts).toContain(preset.headingFontLabel);
      expect(loadedFonts).toContain(preset.bodyFontLabel);
    }
  });

  it("rend EditorialHeading uniquement en italique Serif monochrome (aucun mot coloré ni soulignement)", async () => {
    const theme = LOCKED_THEME_PRESETS[0].theme;
    await act(async () => {
      root.render(
        <EditorialHeading
          as="h1"
          text="Silhouettes *architecturées* & {essentiels}"
          theme={theme}
          accentColorOverride="#2563EB"
        />
      );
    });

    const emphases = Array.from(container.querySelectorAll("em[data-editorial-emphasis='serif-italic']")) as HTMLElement[];
    expect(emphases).toHaveLength(2);
    for (const el of emphases) {
      expect(el.style.color).toBe("inherit");
      expect(el.className).toContain("italic");
    }
    expect(container.querySelector("svg")).toBeNull();
  });

  it("supprime les contrôles Hero destructifs et impose 3 variantes verrouillées + hauteur S/M/L + schéma", async () => {
    const settings: HeroBannerSettings = {
      heroLayout: "editorial-split",
      title: "Collection Automne",
      bannerHeight: "md",
    };
    const onSelectModel = vi.fn();
    const onSettingsChange = vi.fn();
    const onDeviceConfigChange = vi.fn();

    await act(async () => {
      root.render(
        <HeroStep1ShapePanel
          deviceTab="desktop"
          profile={resolveHeroDeviceProfile(settings, "desktop")}
          typedSettings={settings}
          pendingAdaptation={null}
          inputClass="input"
          onChangeDeviceTab={vi.fn()}
          onRequestAdaptation={vi.fn()}
          onConfirmAdaptation={vi.fn()}
          onCancelAdaptation={vi.fn()}
          onSelectModel={onSelectModel}
          onSettingsChange={onSettingsChange}
          onDeviceConfigChange={onDeviceConfigChange}
        />
      );
    });

    expect(container.querySelector('[data-testid="hero-height-slider"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-inner-padding-slider"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-width-floating-btn"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-shadow-color-input"]')).toBeNull();

    expect(container.querySelector('[data-testid="hero-variant-full-bleed"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-variant-split"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-variant-minimal"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-height-semantic-sm"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-height-semantic-md"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-height-semantic-lg"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-scheme-light"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-scheme-sand"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-scheme-dark"]')).toBeNull();

    await act(async () => {
      (container.querySelector('[data-testid="hero-variant-minimal"]') as HTMLButtonElement).click();
    });
    expect(onSelectModel).toHaveBeenCalledWith(
      "minimal",
      expect.objectContaining({ bannerFloating: false })
    );
  });

  it("affiche la variante Hero minimal typographique sans cadre flottant", async () => {
    const theme = LOCKED_THEME_PRESETS[0].theme;
    await act(async () => {
      root.render(
        <SectionHeroBanner
          section={{
            id: "sec-hero-min",
            type: "hero_banner",
            title: "Hero",
            isVisible: true,
            order: 0,
            settings: {
              heroLayout: "minimal",
              title: "Silhouettes *architecturées*",
              subtitle: "Livraison 69 wilayas.",
              ctaText: "Découvrir",
              bannerFloating: true,
            },
            styles: {},
          }}
          theme={theme}
        />
      );
    });

    const sectionEl = container.querySelector('[data-testid="section-hero-banner-root"]') as HTMLElement;
    expect(sectionEl.getAttribute("data-banner-presentation")).toBe("minimal");
    expect(container.querySelector('[data-testid="hero-model-minimal"]')).not.toBeNull();
  });

  it("compacte l'en-tête mobile avec zones tactiles 44x44px et barre d'annonce dérivée du thème", async () => {
    const theme = LOCKED_THEME_PRESETS[0].theme;
    await act(async () => {
      root.render(
        <MemoryRouter>
          <StoreCustomHeaderBar
            theme={theme}
            shopName="Atelier Alger"
            storeConfig={{
              sellerId: "s1",
              shopName: "Atelier Alger",
              shopSlug: "atelier-alger",
              wilaya: "Alger",
              theme,
              announcementBar: {
                enabled: true,
                text: "Livraison 69 wilayas",
                bgColor: "#F97316",
                textColor: "#FFFFFF",
              },
              updatedAt: "2026-12-21T00:00:00Z",
            }}
          />
        </MemoryRouter>
      );
    });

    const ann = container.querySelector('[data-testid="header-announcement-bar"]') as HTMLElement;
    // Orange vif arbitraire neutralisé -> aligné sur le schéma sombre du thème (#141414)
    expect(ann.style.backgroundColor).toBe("rgb(20, 20, 20)");

    const menuBtn = container.querySelector('[data-testid="header-mobile-menu-btn"]') as HTMLElement;
    const cartBtn = container.querySelector('[data-testid="header-cart-btn"]') as HTMLElement;
    expect(menuBtn.className).toContain("min-w-[44px]");
    expect(menuBtn.className).toContain("min-h-[44px]");
    expect(cartBtn.className).toContain("min-w-[44px]");
    expect(cartBtn.className).toContain("min-h-[44px]");
  });

  it("supprime le placeholder gris 'Visuel produit' et fournit 4 produits Mode 3:4 réalistes en DA", async () => {
    expect(FASHION_STARTER_PRODUCTS).toHaveLength(4);
    for (const p of FASHION_STARTER_PRODUCTS) {
      expect(p.price).toBeGreaterThan(0);
      expect(p.image).toBeTruthy();
    }

    const theme = LOCKED_THEME_PRESETS[0].theme;
    await act(async () => {
      root.render(
        <MemoryRouter>
          <SectionProductItemCard
            product={{ ...FASHION_STARTER_PRODUCTS[0], image: "", images: [] }}
            cardIndex={0}
            cardStyle="minimal"
            aspectRatio="3/4"
            imagePosition="center"
            imageFit="cover"
            accentColor={theme.accentColor || theme.primaryColor}
            theme={theme}
          />
        </MemoryRouter>
      );
    });

    expect(container.textContent).not.toContain("Visuel produit");
    const fallbackImg = container.querySelector('[data-testid="product-card-editorial-fallback"]') as HTMLImageElement | null;
    expect(fallbackImg).not.toBeNull();
    expect(fallbackImg?.getAttribute("src")).toBeTruthy();
  });
});
