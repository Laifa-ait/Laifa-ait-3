// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HeroBannerSettings } from "../../domains/seller/customPage.types";
import type { Product } from "../../domains/product/product.types";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { resolveHeroDeviceProfile } from "../../components/Store/sections/hero/heroResponsiveHelper";
import { HeroStep1ShapePanel } from "../../pages/Seller/StoreBuilder/components/inspector/hero/HeroStep1ShapePanel";
import { HeroColorElementPickers } from "../../pages/Seller/StoreBuilder/components/inspector/hero/HeroColorElementPickers";
import { HeroTextFrameControls } from "../../pages/Seller/StoreBuilder/components/inspector/hero/HeroTextFrameControls";
import { HeroCtaButtonControls } from "../../pages/Seller/StoreBuilder/components/inspector/hero/HeroCtaButtonControls";
import { useStudioStore } from "../../pages/Seller/StoreBuilder/store/useStudioStore";

const SAMPLE_PRODUCTS: Product[] = [
  { id: "p1", name: "Robe Soie", price: 8900, category: "Mode", sellerId: "s1", status: "active", stock: 5 } as Product,
];

function renderInDom(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(node); });
  return { container, unmount: () => { act(() => root.unmount()); container.remove(); } };
}

describe("Partie 9 — Éditeur Bannière Hero (9A + 9B + 9C)", () => {
  beforeEach(() => {
    useStudioStore.setState({ selectedSubElement: null, viewport: "desktop" });
  });

  it("émet un seul patch atomique au choix d'une variante, affiche les wireframes et branche l'adaptation mobile", () => {
    const onSelectModel = vi.fn();
    const onSettingsChange = vi.fn();
    const onRequestAdaptation = vi.fn();
    const onResetDeviceProfile = vi.fn();
    const settings: HeroBannerSettings = { heroLayout: "editorial-split", title: "Collection" };
    const profile = resolveHeroDeviceProfile(settings, "mobile");

    const view = renderInDom(
      <HeroStep1ShapePanel
        deviceTab="mobile"
        profile={profile}
        typedSettings={settings}
        pendingAdaptation={null}
        hasCustomDeviceProfile={true}
        inputClass=""
        onChangeDeviceTab={vi.fn()}
        onRequestAdaptation={onRequestAdaptation}
        onConfirmAdaptation={vi.fn()}
        onCancelAdaptation={vi.fn()}
        onResetDeviceProfile={onResetDeviceProfile}
        onSelectModel={onSelectModel}
        onSettingsChange={onSettingsChange}
        onDeviceConfigChange={vi.fn()}
      />
    );

    expect(view.container.querySelector('[data-testid="hero-wireframe-editorial-split"]')).not.toBeNull();
    expect(view.container.querySelector('[data-testid="hero-device-adaptation-bar-mobile"]')).not.toBeNull();
    act(() => { (view.container.querySelector('[data-testid="hero-request-adaptation-mobile"]') as HTMLButtonElement).click(); });
    expect(onRequestAdaptation).toHaveBeenCalledTimes(1);
    act(() => { (view.container.querySelector('[data-testid="hero-reset-device-profile-mobile"]') as HTMLButtonElement).click(); });
    expect(onResetDeviceProfile).toHaveBeenCalledTimes(1);

    const cinemaBtn = view.container.querySelector('[data-testid="hero-variant-full-bleed"]') as HTMLButtonElement;
    act(() => { cinemaBtn.click(); });
    expect(onSelectModel).toHaveBeenCalledTimes(1);
    expect(onSettingsChange).not.toHaveBeenCalled();
    view.unmount();
  });

  it("affiche le ratio WCAG et préserve la hiérarchie titre/sous-titre lors de l'inversion", () => {
    const onSettingsChange = vi.fn();
    const settings: Partial<HeroBannerSettings> = {
      heroLayout: "editorial-split",
      bannerBgColor: "#FFFFFF",
      titleColor: "#0F172A",
      subtitleColor: "#475569",
      textFrame: { enabled: true, bgColor: "#FFFFFF" },
    };
    const view = renderInDom(
      <HeroColorElementPickers
        activeModel="editorial-split"
        settings={settings}
        theme={DEFAULT_MODERN_THEME}
        supportsBadgeAndSecondaryCta={true}
        onSettingsChange={onSettingsChange}
      />
    );
    expect(view.container.querySelector('[data-testid="hero-wcag-ratio-badge"]')?.textContent).toContain("AA");
    act(() => { (view.container.querySelector('[data-testid="hero-invert-colors-btn"]') as HTMLButtonElement).click(); });
    const patch = onSettingsChange.mock.calls[0][0] as Record<string, unknown>;
    expect(patch.titleColor).not.toBe(patch.subtitleColor);
    expect((patch.textFrame as Record<string, unknown>).bgColor).toBe("#0F172A");
    view.unmount();
  });

  it("préserve paddingXPx/paddingYPx/maxWidthPx/borderRadiusPx au changement de preset HeroTextFrame et expose ARIA", () => {
    const onSettingsChange = vi.fn();
    const settings: HeroBannerSettings = {
      heroLayout: "atelier-collage",
      textFrame: { enabled: true, placement: "overlay", paddingXPx: 28, paddingYPx: 20, maxWidthPx: 500, borderRadiusPx: 18 },
    };
    const view = renderInDom(
      <HeroTextFrameControls
        activeModel="atelier-collage"
        settings={settings}
        theme={DEFAULT_MODERN_THEME}
        profile={resolveHeroDeviceProfile(settings, "desktop")}
        onSettingsChange={onSettingsChange}
      />
    );
    expect(view.container.querySelector('[data-testid="hero-text-frame-expand"]')?.getAttribute("aria-expanded")).toBe("true");
    expect(view.container.querySelector('[role="tablist"]')).not.toBeNull();
    const firstPreset = view.container.querySelector('[data-testid^="hero-text-frame-preset-"]') as HTMLButtonElement;
    act(() => { firstPreset.click(); });
    const framePatch = onSettingsChange.mock.calls[0][1] as Record<string, unknown>;
    expect(framePatch.paddingXPx).toBe(28);
    expect(framePatch.paddingYPx).toBe(20);
    expect(framePatch.maxWidthPx).toBe(500);
    expect(framePatch.borderRadiusPx).toBe(18);
    view.unmount();
  });

  it("réinitialise ctaLink sur catalog et conserve le 2e bouton ouvert quand son texte est effacé", () => {
    const onSettingsChange = vi.fn();
    const view = renderInDom(
      <HeroCtaButtonControls
        activeModel="editorial-split"
        settings={{
          ctaTargetType: "product",
          ctaTargetProductId: "p1",
          ctaLink: "#product-p1",
          showSecondaryCta: true,
          secondaryCtaText: "Voir",
          secondaryCtaLink: "#catalog",
        }}
        theme={DEFAULT_MODERN_THEME}
        products={SAMPLE_PRODUCTS}
        supportsBadgeAndSecondaryCta={true}
        inputClass=""
        onSettingsChange={onSettingsChange}
      />
    );

    const destSelect = view.container.querySelector('[data-testid="hero-cta-destination-select"]') as HTMLSelectElement;
    act(() => {
      destSelect.value = "catalog";
      destSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(onSettingsChange).toHaveBeenCalledWith(expect.objectContaining({
      ctaTargetType: "catalog",
      ctaLink: "#catalog",
      ctaTargetProductId: undefined,
    }));

    onSettingsChange.mockClear();
    const secText = view.container.querySelector('[data-testid="hero-secondary-cta-text-input"]') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    act(() => {
      setter?.call(secText, "");
      secText.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(onSettingsChange).toHaveBeenCalledWith("secondaryCtaText", "");
    expect(view.container.querySelector('[data-testid="hero-secondary-cta-dest-select"]')).not.toBeNull();
    view.unmount();
  });
});
