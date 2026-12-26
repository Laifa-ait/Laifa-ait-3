// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { CustomPageSection, CustomPageTheme } from "../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { HERO_VARIANT_CATALOG } from "../pages/Seller/StoreBuilder/components/inspector/hero/heroVariantCatalog";
import { HeroStep1ShapePanel } from "../pages/Seller/StoreBuilder/components/inspector/hero/HeroStep1ShapePanel";
import { resolveHeroDeviceProfile } from "../components/Store/sections/hero/heroResponsiveHelper";
import { ALL_HERO_LAYOUT_MODELS } from "../components/Store/sections/hero/heroLayoutModels";
import { StoreSectionRenderer } from "../components/Store/sections/StoreSectionRenderer";
import { PuckPublicRenderer } from "../pages/Seller/StoreBuilder/engine/PuckPublicRenderer";
import { olmartPuckConfig } from "../pages/Seller/StoreBuilder/engine/puck.config";
import { PUCK_MAX_NESTING_DEPTH, validateAndSanitizePuckLayout } from "../security/puckLayoutValidator";
import { sanitizeOlmartPuckData } from "../pages/Seller/StoreBuilder/engine/puck.data";
import { ContactFooterContentEditor } from "../pages/Seller/StoreBuilder/components/inspector/content/ContactFooterContentEditor";
import { buildV21NestedChain, buildV21SamplePuckData } from "./helpers/studioV21Fixtures";

function renderInDom(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(node); });
  return {
    container,
    unmount: () => { act(() => root.unmount()); container.remove(); },
  };
}

describe("Olmart Studio Lot V2.1 — Déverrouillages & 3 conteneurs maîtres", () => {
  const theme: CustomPageTheme = { ...DEFAULT_MODERN_THEME };

  it("débloque les 16 variantes Hero, la hauteur libre et préserve rayon/ombre", () => {
    expect(ALL_HERO_LAYOUT_MODELS.length).toBe(16);
    expect(HERO_VARIANT_CATALOG.length).toBe(16);

    const onSettingsChange = vi.fn();
    const settings = {
      title: "Atelier V2.1",
      heroLayout: "editorial-split" as const,
      borderRadiusPx: 20,
      bannerShadow: "floating" as const,
      bannerShadowEnabled: true,
      heightPx: 480,
    };
    const profile = resolveHeroDeviceProfile(settings, "desktop");
    const { container, unmount } = renderInDom(
      <HeroStep1ShapePanel
        deviceTab="desktop" profile={profile} typedSettings={settings} storeTheme={theme}
        pendingAdaptation={null} inputClass="input" onChangeDeviceTab={() => {}}
        onRequestAdaptation={() => {}} onConfirmAdaptation={() => {}} onCancelAdaptation={() => {}}
        onSelectModel={vi.fn()} onSettingsChange={onSettingsChange} onDeviceConfigChange={vi.fn()}
      />
    );

    expect(container.querySelector('[data-testid="hero-locked-variants-group"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="hero-all-variants-grid"]')).not.toBeNull();
    for (const variant of HERO_VARIANT_CATALOG) {
      expect(container.querySelector(`[data-testid="${variant.testId}"]`)).not.toBeNull();
    }

    act(() => { (container.querySelector('[data-testid="hero-variant-glass-dock"]') as HTMLButtonElement).click(); });
    const variantPatch = onSettingsChange.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(variantPatch.heroLayout).toBe("glass-dock");
    expect(variantPatch.borderRadiusPx).toBeUndefined();
    expect(variantPatch.bannerShadow).toBeUndefined();

    act(() => { (container.querySelector('[data-testid="hero-scheme-dark"]') as HTMLButtonElement).click(); });
    const schemePatch = onSettingsChange.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(schemePatch.colorScheme).toBe("dark");
    expect(schemePatch.bannerShadow).toBeUndefined();

    const heightSlider = container.querySelector('[data-testid="hero-custom-height-slider"]') as HTMLInputElement;
    expect(heightSlider.min).toBe("240");
    expect(heightSlider.max).toBe("840");
    unmount();
  });

  it("autorise l'opacité section de 0% à 100% dans StoreSectionRenderer", () => {
    const secZero: CustomPageSection<"brand_story"> = {
      id: "sec_op_0", type: "brand_story", title: "Opacité zéro", isVisible: true, order: 0,
      settings: { heading: "Test", bodyText: "Texte", sectionOpacity: 0 } as CustomPageSection<"brand_story">["settings"],
    };
    const { container, unmount } = renderInDom(
      <StoreSectionRenderer section={secZero} theme={theme} products={[]} isEditable={false} />
    );
    const wrapper = container.querySelector('[data-studio-section-id="sec_op_0"]') as HTMLElement | null;
    expect(wrapper?.style.opacity).toBe("0");
    unmount();
  });

  it("permet de masquer ou personnaliser le badge canal Olmart du Footer", () => {
    const hiddenFooter: CustomPageSection<"contact_footer"> = {
      id: "cf_hidden", type: "contact_footer", title: "Footer libre", isVisible: true, order: 0,
      settings: { workingHours: "10h-20h", showInternalChannelBadge: false } as CustomPageSection<"contact_footer">["settings"],
    };
    const customFooter: CustomPageSection<"contact_footer"> = {
      id: "cf_custom", type: "contact_footer", title: "Footer custom", isVisible: true, order: 1,
      settings: { internalChannelLabel: "Support Alger 7j/7" } as CustomPageSection<"contact_footer">["settings"],
    };
    const { container, unmount } = renderInDom(
      <div>
        <StoreSectionRenderer section={hiddenFooter} theme={theme} products={[]} isEditable={false} />
        <StoreSectionRenderer section={customFooter} theme={theme} products={[]} isEditable={false} />
        <ContactFooterContentEditor
          settings={{ showInternalChannelBadge: true, internalChannelLabel: "Support VIP" }}
          inputClass="input" labelClass="label" onSettingsChange={vi.fn()}
        />
      </div>
    );
    expect(container.querySelectorAll('[data-testid="contact-footer-internal-channel"]').length).toBe(1);
    expect(container.textContent).toContain("Support Alger 7j/7");
    expect(container.querySelector('[data-testid="contact-footer-toggle-internal-badge"]')).not.toBeNull();
    unmount();
  });

  it("enregistre et rend Frame, Grid (Subgrid), ArtboardOverlay et OverlayItem", () => {
    expect(olmartPuckConfig.components.Frame).toBeDefined();
    expect(olmartPuckConfig.components.Grid).toBeDefined();
    expect(olmartPuckConfig.components.ArtboardOverlay).toBeDefined();
    expect(olmartPuckConfig.components.OverlayItem).toBeDefined();

    const { container, unmount } = renderInDom(
      <PuckPublicRenderer puckData={buildV21SamplePuckData()} fallbackSections={[]} theme={theme} products={[]} />
    );
    expect(container.querySelector('[data-puck-structural="Frame"]')).not.toBeNull();
    const gridEl = container.querySelector('[data-puck-structural="Grid"]') as HTMLElement | null;
    expect(gridEl?.getAttribute("data-cols-desktop")).toBe("4");
    expect(gridEl?.getAttribute("data-subgrid")).toBe("true");
    expect(container.querySelector('[data-puck-structural="ArtboardOverlay"]')).not.toBeNull();
    const overlayEl = container.querySelector('[data-puck-structural="OverlayItem"]') as HTMLElement | null;
    expect(overlayEl?.style.insetInlineStart).toBe("10%");
    expect(overlayEl?.style.opacity).toBe("0.85");
    unmount();
  });

  it("valide une imbrication de profondeur 8, assainit styleAst, et rejette la profondeur 9", () => {
    const valid8 = {
      root: { props: { title: "Profondeur 8", schemaVersion: 3 } },
      content: [buildV21NestedChain(PUCK_MAX_NESTING_DEPTH)],
    };
    const res = validateAndSanitizePuckLayout(valid8);
    expect(res.nodeCount).toBe(PUCK_MAX_NESTING_DEPTH + 1);
    const rootStyle = res.puckData.content[0].props.styleAst as {
      desktop?: { base?: Record<string, unknown> };
    };
    expect(rootStyle?.desktop?.base?.backgroundImage).toBe("linear-gradient(120deg, #0f172a, #2563eb)");
    expect(rootStyle?.desktop?.base?.padding).toBeUndefined();
    expect(sanitizeOlmartPuckData(valid8).content.length).toBe(1);

    const invalid9 = {
      root: { props: { title: "Trop profond", schemaVersion: 3 } },
      content: [buildV21NestedChain(PUCK_MAX_NESTING_DEPTH + 1)],
    };
    expect(() => validateAndSanitizePuckLayout(invalid9)).toThrow(/profondeur/i);
  });
});
