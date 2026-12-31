// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection, SellerStoreConfig } from "../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { buildDomainSectionPuckComponents } from "../pages/Seller/StoreBuilder/engine/catalog/domainSectionFactory";
import {
  syncHeroSettingsFromStylesPatch,
  syncHeroStylesFromSettingsPatch,
} from "../pages/Seller/StoreBuilder/components/inspector/heroStyleSyncHelper";
import { StudioWorkspace } from "../pages/Seller/StoreBuilder/StudioWorkspace";
import { resolveHeroDeviceProfile } from "../components/Store/sections/hero/heroResponsiveHelper";
import {
  resolveBannerEffectiveShadow,
  resolveHeroBorderRadiusCss,
} from "../components/Store/sections/hero/heroVisualEffectsHelper";

const mountedRoots: Array<{ root: Root; container: HTMLDivElement }> = [];

function mount(ui: React.ReactElement): HTMLDivElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });
  act(() => {
    root.render(<MemoryRouter>{ui}</MemoryRouter>);
  });
  return container;
}

afterEach(() => {
  while (mountedRoots.length > 0) {
    const entry = mountedRoots.pop()!;
    act(() => {
      entry.root.unmount();
    });
    entry.container.remove();
  }
});

describe("Studio Vendeur Olmart — Phase 2 Unification", () => {
  it("drops dead duplicate fields/renderFields/resolveFields from domainSectionFactory while keeping permissions and render", () => {
    const domainComponents = buildDomainSectionPuckComponents();
    const entries = Object.values(domainComponents);
    expect(entries.length).toBeGreaterThan(10);
    for (const cfg of entries) {
      expect(cfg.fields).toBeUndefined();
      expect(cfg.renderFields).toBeUndefined();
      expect(cfg.resolveFields).toBeUndefined();
      expect(typeof cfg.render).toBe("function");
      expect(typeof cfg.resolvePermissions).toBe("function");
      expect(typeof cfg.resolveData).toBe("function");
    }
  });

  it("syncs bannerFloating / floatingCard patches bidirectionally, clears them on full width, and drops floating radius/shadow branches for cinema-full", () => {
    expect(syncHeroStylesFromSettingsPatch({ floatingCard: false }, { bannerFloating: true }).floatingCard).toBe(true);
    expect(syncHeroSettingsFromStylesPatch({ bannerFloating: false }, { floatingCard: true }).bannerFloating).toBe(true);
    expect(syncHeroStylesFromSettingsPatch({ floatingCard: true }, { containerMode: "full" }).floatingCard).toBe(false);
    expect(syncHeroSettingsFromStylesPatch({ bannerFloating: true }, { containerWidth: "full" }).bannerFloating).toBe(false);

    const profile = resolveHeroDeviceProfile({ heroLayout: "cinema-full", borderRadiusPx: 0 }, "desktop");
    expect(resolveHeroBorderRadiusCss({ heroLayout: "cinema-full", bannerFloating: true }, profile)).toBe("0px");
    expect(
      resolveBannerEffectiveShadow({ heroLayout: "cinema-full", bannerFloating: true, bannerShadow: "none" }, DEFAULT_MODERN_THEME)
    ).toBeUndefined();
  });

  it("unifies Layers (Calques) and Insert (Ajouter) tabs and renders Puck Outline only in Calques once a structural block exists", async () => {
    const storeConfig: SellerStoreConfig = {
      sellerId: "seller_p2",
      shopName: "Atelier Phase 2",
      shopSlug: "atelier-phase-2",
      wilaya: "Alger",
      theme: DEFAULT_MODERN_THEME,
      updatedAt: "2026-12-24T10:00:00.000Z",
    };
    const sections: CustomPageSection[] = [
      { id: "hero_p2", type: "hero_banner", title: "Bannière", settings: { title: "Salut", heroLayout: "minimal" }, isVisible: true, order: 0 },
    ];
    const dom = mount(
      <StudioWorkspace
        saveStatus="saved"
        storeConfig={storeConfig}
        sections={sections}
        products={[]}
        selectedSectionId="hero_p2"
        setSelectedSectionId={vi.fn()}
        addSection={vi.fn()}
        updateSection={vi.fn()}
        reorderSections={vi.fn()}
        deleteSection={vi.fn()}
        toggleVisibility={vi.fn()}
        saveStoreConfig={vi.fn().mockResolvedValue(undefined)}
        publishStudio={vi.fn().mockResolvedValue(true)}
      />
    );

    const calquesTab = dom.querySelector('[data-testid="tree-tab-sections-btn"]') as HTMLButtonElement | null;
    const ajouterTab = dom.querySelector('[data-testid="tree-tab-puck-blocks-btn"]') as HTMLButtonElement | null;
    expect(calquesTab?.textContent).toBe("Calques");
    expect(ajouterTab?.textContent).toBe("Ajouter");
    // No structural blocks yet -> no redundant Puck outline, flat list shown
    expect(dom.querySelector('[data-testid="unified-puck-layers-section"]')).toBeNull();
    expect(dom.querySelector('[data-testid="tree-flat-sections-list"]')).not.toBeNull();

    // Switch to Ajouter tab -> no duplicate Puck.Outline in the insert drawer
    await act(async () => { ajouterTab?.click(); await new Promise((r) => setTimeout(r, 0)); });
    expect(dom.querySelector('[data-testid="olmart-puck-outline"]')).toBeNull();

    // Insert a structural SpacerBlock, then return to Calques -> unified Puck outline replaces flat list
    let insertSpacer: HTMLButtonElement | null = null;
    for (let i = 0; i < 40 && !insertSpacer; i += 1) {
      await act(async () => { await new Promise((r) => setTimeout(r, 15)); });
      insertSpacer = dom.querySelector('[data-testid="puck-quick-insert-SpacerBlock"]') as HTMLButtonElement | null;
    }
    expect(insertSpacer).not.toBeNull();
    await act(async () => { insertSpacer?.click(); await new Promise((r) => setTimeout(r, 0)); });
    await act(async () => { calquesTab?.click(); await new Promise((r) => setTimeout(r, 0)); });
    expect(dom.querySelector('[data-testid="unified-puck-layers-section"]')).not.toBeNull();
    expect(dom.querySelector('[data-testid="olmart-puck-outline"]')).not.toBeNull();
    expect(dom.querySelector('[data-testid="tree-flat-sections-list"]')).toBeNull();
  });
});
