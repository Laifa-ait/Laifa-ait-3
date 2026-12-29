// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection, StoreConfig } from "../../domains/seller/customPage.types";
import {
  buildPublicProfileSyncFields,
  hasPublicProfileMirrorChanges,
} from "../../domains/seller/services/storeLayout.storage";
import { ThemeArchetypesTab, ALL_ARCHETYPES } from "../../pages/Seller/StoreBuilder/components/context/ThemeArchetypesTab";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

const BASE_CONFIG: StoreConfig = {
  sellerId: "seller_1",
  shopName: "Atelier Test",
  shopSlug: "atelier-test",
  shopDescription: "Description initiale",
  wilaya: "Alger",
  commune: "Hydra",
  logoUrl: "https://cdn.olmart.dz/logo.webp",
  bannerUrl: "https://cdn.olmart.dz/banner.webp",
  theme: DEFAULT_MODERN_THEME,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const SAMPLE_SECTIONS: CustomPageSection[] = [
  {
    id: "sec_hero_1",
    type: "hero_banner",
    order: 0,
    isVisible: true,
    settings: { title: "Hero" },
    styles: {},
  },
];

describe("hasPublicProfileMirrorChanges & ThemeArchetypesTab single config save", () => {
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

  it("skips users/publicProfiles mirror writes when only non-profile config fields change", () => {
    expect(hasPublicProfileMirrorChanges(null, BASE_CONFIG)).toBe(true);
    expect(
      hasPublicProfileMirrorChanges(BASE_CONFIG, {
        ...BASE_CONFIG,
        theme: { ...BASE_CONFIG.theme, primaryColor: "#111827" },
        updatedAt: "2026-01-02T00:00:00.000Z",
      })
    ).toBe(false);
    expect(
      hasPublicProfileMirrorChanges(BASE_CONFIG, {
        ...BASE_CONFIG,
        shopName: "Nouveau Nom",
      })
    ).toBe(true);
    expect(
      hasPublicProfileMirrorChanges(BASE_CONFIG, {
        ...BASE_CONFIG,
        shopSlug: "nouveau-slug",
      })
    ).toBe(true);
    expect(
      hasPublicProfileMirrorChanges(BASE_CONFIG, {
        ...BASE_CONFIG,
        logoUrl: "https://cdn.olmart.dz/logo-v2.webp",
      })
    ).toBe(true);

    const synced = buildPublicProfileSyncFields(BASE_CONFIG, { shopName: "Atelier Test" });
    expect(synced.shopName).toBe("Atelier Test");
    expect(synced.shopSlug).toBe("atelier-test");
    expect(synced.logoUrl).toBe("https://cdn.olmart.dz/logo.webp");
  });

  it("confirming full archetype apply does not fire onApplyThemeOnly alongside onApplyFullArchetype", async () => {
    const onSelectArchetype = vi.fn();
    const onApplyThemeOnly = vi.fn().mockResolvedValue(undefined);
    const onApplyFullArchetype = vi.fn().mockResolvedValue(undefined);

    await act(async () => {
      root.render(
        <ThemeArchetypesTab
          theme={DEFAULT_MODERN_THEME}
          sections={SAMPLE_SECTIONS}
          onSelectArchetype={onSelectArchetype}
          onApplyThemeOnly={onApplyThemeOnly}
          onApplyFullArchetype={onApplyFullArchetype}
        />
      );
    });

    const applyBtn = container.querySelector(
      `[data-testid="apply-full-archetype-${ALL_ARCHETYPES[0].id}"]`
    ) as HTMLButtonElement;
    await act(async () => {
      applyBtn.click();
    });

    const confirmBtn = container.querySelector(
      '[data-testid="confirm-apply-archetype-btn"]'
    ) as HTMLButtonElement;
    await act(async () => {
      confirmBtn.click();
    });

    expect(onSelectArchetype).toHaveBeenCalledTimes(1);
    expect(onApplyFullArchetype).toHaveBeenCalledTimes(1);
    expect(onApplyThemeOnly).not.toHaveBeenCalled();
  });
});
