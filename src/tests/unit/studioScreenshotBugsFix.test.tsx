// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSmartHeroFromCatalog } from "../../pages/Seller/StoreBuilder/constants/heroBannerModels";
import { HeroModelSpecificConfigPanel } from "../../pages/Seller/StoreBuilder/components/inspector/hero/HeroModelSpecificConfigPanel";
import { StudioInlineMediaBanner } from "../../pages/Seller/StoreBuilder/components/studio/StudioInlineMediaBanner";
import { syncHeroSettingsFromStylesPatch } from "../../pages/Seller/StoreBuilder/components/inspector/heroStyleSyncHelper";
import { resolveHeroDeviceProfile } from "../../components/Store/sections/hero/heroResponsiveHelper";
import { MAX_INLINE_RASTER_DATA_URI_CHARS } from "../../security/studioInlineMediaGuard";
import type { Product } from "../../domains/product/product.types";
import type { CustomPageSection, HeroBannerSettings } from "../../domains/seller/customPage.types";

const HUGE_JPEG = `data:image/jpeg;base64,${"A".repeat(MAX_INLINE_RASTER_DATA_URI_CHARS + 1200)}`;

describe("Screenshot regressions — Remplir Base64, Vert sauge textFrame, and Banner diagnostics", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it("buildSmartHeroFromCatalog never copies legacy oversized Base64 product photos into the 4 hero image fields", () => {
    const legacyProduct = {
      id: "p1",
      name: "Parfum Atelier",
      description: "Extrait signature",
      price: 4500,
      image: HUGE_JPEG,
      images: [HUGE_JPEG],
      stock: 5,
      status: "active",
      isActive: true,
    } as unknown as Product;

    const patch = buildSmartHeroFromCatalog([legacyProduct], "beaute", "Alger", "editorial-split");
    expect(patch.imageUrl).toBe("");
    expect(patch.secondaryImageUrl).toBe("");
    expect(patch.tertiaryImageUrl).toBeUndefined();
    expect(patch.bentoTopCardImage).toBe("");
    expect(patch.heroSwapImages).toEqual([]);
    expect(patch.title).toBe("Parfum Atelier");
  });

  it("syncs dark textFrame bgColor to light sage when switching to Vert sauge palette and clears gradientColor2", async () => {
    const onSettingsChange = vi.fn();
    const settings: Partial<HeroBannerSettings> = {
      heroLayout: "editorial-split",
      paletteId: "midnight-silver",
      bannerBgColor: "#0F172A",
      titleColor: "#F8FAFC",
      textFrame: {
        enabled: true,
        bgColor: "#1E293B",
        gradientColor2: "#0F172A",
        borderColor: "#FFFFFF",
      },
    };
    const profile = resolveHeroDeviceProfile(settings, "desktop");

    await act(async () => {
      root.render(
        <HeroModelSpecificConfigPanel
          activeStep={2}
          activeModel="editorial-split"
          deviceTab="desktop"
          profile={profile}
          settings={settings as Record<string, unknown>}
          products={[]}
          inputClass=""
          labelClass=""
          onSettingsChange={onSettingsChange}
          onDeviceConfigChange={vi.fn()}
        />
      );
    });

    await act(async () => {
      (container.querySelector('[data-testid="hero-palette-sage-linen"]') as HTMLButtonElement).click();
    });

    expect(onSettingsChange).toHaveBeenCalledWith(
      expect.objectContaining({
        paletteId: "sage-linen",
        bannerBgColor: "#F2F5F3",
        titleColor: "#14261D",
        textFrame: expect.objectContaining({
          bgColor: "#F2F5F3",
          gradientColor2: undefined,
          borderColor: "#0F172A",
        }),
      })
    );

    const styleSynced = syncHeroSettingsFromStylesPatch(settings as Record<string, unknown>, {
      colorScheme: "scheme_1",
      backgroundColor: "#FFFFFF",
      textColor: "#0F172A",
    });
    expect((styleSynced.textFrame as Record<string, unknown>).bgColor).toBe("#FFFFFF");
    expect((styleSynced.textFrame as Record<string, unknown>).gradientColor2).toBeUndefined();
  });

  it("shows duplicate count, exact field paths, and the real Storage failure message in StudioInlineMediaBanner", async () => {
    const sections: CustomPageSection[] = [
      {
        id: "hero_1",
        type: "hero_banner",
        title: "Hero",
        isVisible: true,
        order: 0,
        styles: {},
        settings: {
          imageUrl: HUGE_JPEG,
          secondaryImageUrl: HUGE_JPEG,
          bentoTopCardImage: HUGE_JPEG,
          heroSwapImages: [HUGE_JPEG],
        },
      },
    ];
    const onUploadMedia = vi.fn().mockRejectedValue(new Error("storage/unauthorized: Facturation désactivée"));

    await act(async () => {
      root.render(
        <StudioInlineMediaBanner
          sections={sections}
          onUploadMedia={onUploadMedia}
          onReplaceSections={vi.fn()}
        />
      );
    });

    const bannerText = container.querySelector('[data-testid="studio-oversized-media-banner"]')?.textContent || "";
    expect(bannerText).toContain("4 images Base64 détectées");
    expect(bannerText).toContain("3 doublons");
    const pathsText = container.querySelector('[data-testid="studio-inline-media-paths"]')?.textContent || "";
    expect(pathsText).toContain("hero_banner.settings.imageUrl");
    expect(pathsText).toContain("hero_banner.settings.heroSwapImages[0]");

    await act(async () => {
      (container.querySelector('[data-testid="studio-migrate-inline-media-btn"]') as HTMLButtonElement).click();
    });
    const errorText = container.querySelector('[data-testid="studio-inline-media-error"]')?.textContent || "";
    expect(errorText).toContain("storage/unauthorized: Facturation désactivée");
  });
});
