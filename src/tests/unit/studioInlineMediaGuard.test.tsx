// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearOversizedInlineMedia,
  dataUriToImageFile,
  deduplicateOversizedHeroMedia,
  inspectSectionsInlineMedia,
  isOversizedInlineDataUri,
  MAX_INLINE_RASTER_DATA_URI_CHARS,
  MAX_INLINE_SVG_DATA_URI_CHARS,
  replaceOversizedInlineMedia,
} from "../../security/studioInlineMediaGuard";
import { saveDraftLayoutSchema } from "../../domains/seller/validators/storeLayout.schema";
import { validateAndSanitizePuckLayout } from "../../security/puckLayoutValidator";
import { STUDIO_BACKDROP_PRESETS } from "../../pages/Seller/StoreBuilder/components/inspector/content/studioStockPhotos";
import { StudioMediaProvider } from "../../pages/Seller/StoreBuilder/context/StudioMediaContext";
import { StudioImagePicker } from "../../pages/Seller/StoreBuilder/components/inspector/content/StudioImagePicker";
import { StudioInlineMediaBanner } from "../../pages/Seller/StoreBuilder/components/studio/StudioInlineMediaBanner";
import type { CustomPageSection, MediaGalleryItem } from "../../domains/seller/customPage.types";

const SMALL_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const HUGE_PNG = `data:image/png;base64,${"A".repeat(MAX_INLINE_RASTER_DATA_URI_CHARS + 500)}`;
const HUGE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg">${"x".repeat(MAX_INLINE_SVG_DATA_URI_CHARS + 200)}</svg>`)}`;

function makeHeroSection(settings: Record<string, unknown>): CustomPageSection {
  return {
    id: "hero_1",
    type: "hero_banner",
    title: "Hero",
    isVisible: true,
    order: 0,
    styles: {},
    settings,
  };
}

describe("studioInlineMediaGuard — prevention, telemetry, and recovery", () => {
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

  it("allows small safe SVGs and 1x1 PNG while rejecting oversized raster and SVG data URIs", () => {
    expect(isOversizedInlineDataUri(SMALL_PNG)).toBe(false);
    for (const preset of STUDIO_BACKDROP_PRESETS) {
      expect(isOversizedInlineDataUri(preset.url)).toBe(false);
    }
    expect(isOversizedInlineDataUri(HUGE_PNG)).toBe(true);
    expect(isOversizedInlineDataUri(HUGE_SVG)).toBe(true);
    expect(isOversizedInlineDataUri("https://cdn.olmart.dz/hero.webp")).toBe(false);
  });

  it("rejects oversized inline base64 in saveDraftLayoutSchema and Puck URL validator with actionable French error", () => {
    const ok = saveDraftLayoutSchema.safeParse({
      sections: [makeHeroSection({ title: "OK", imageUrl: STUDIO_BACKDROP_PRESETS[5].url })],
    });
    expect(ok.success).toBe(true);

    const bad = saveDraftLayoutSchema.safeParse({
      sections: [makeHeroSection({ title: "Trop lourd", imageUrl: HUGE_PNG })],
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(JSON.stringify(bad.error.issues)).toMatch(/Base64|Médiathèque|Storage/i);
    }

    expect(() =>
      validateAndSanitizePuckLayout({
        root: { props: { schemaVersion: 3, title: "Home" } },
        content: [{ type: "HeroBannerBlock", props: { id: "h1", imageUrl: HUGE_PNG } }],
      })
    ).toThrow(/Base64|Médiathèque|Storage/i);
  });

  it("reports exact field path, mime, bytes, and duplicate count without exposing image content", () => {
    const sections = [
      makeHeroSection({
        imageUrl: HUGE_PNG,
        backgroundImage: HUGE_PNG,
        mobileImageUrl: HUGE_PNG,
      }),
    ];
    const diag = inspectSectionsInlineMedia(sections);
    expect(diag.hasInlineDataUri).toBe(true);
    expect(diag.hasOversizedInlineDataUri).toBe(true);
    expect(diag.oversizedDataUriCount).toBe(3);
    expect(diag.duplicateOversizedFieldCount).toBe(2);
    expect(diag.largestFieldKey).toBe("imageUrl");
    expect(diag.largestFieldPath).toBe("hero_banner.settings.imageUrl");
    expect(diag.largestFieldMime).toBe("image/png");
    expect(diag.largestFieldBytes).toBeGreaterThan(MAX_INLINE_RASTER_DATA_URI_CHARS);

    const deduped = deduplicateOversizedHeroMedia(sections);
    expect(deduped.removedDuplicates).toBe(2);
    expect(deduped.savedBytes).toBeGreaterThan(0);
    const nextSettings = deduped.sections[0].settings as Record<string, unknown>;
    expect(nextSettings.imageUrl).toBe(HUGE_PNG);
    expect(nextSettings.backgroundImage).toBeUndefined();
    expect(nextSettings.mobileImageUrl).toBeUndefined();
  });

  it("blocks oversized base64 pasted into StudioImagePicker URL input", async () => {
    const onChange = vi.fn();
    await act(async () => {
      root.render(
        <StudioMediaProvider value={{ mediaGallery: [], isUploading: false, uploadProgress: 0 }}>
          <StudioImagePicker label="Photo hero" value="" onChange={onChange} />
        </StudioMediaProvider>
      );
    });
    await act(async () => {
      (container.querySelector('[data-testid="image-picker-url-btn"]') as HTMLButtonElement).click();
    });
    const input = container.querySelector('[data-testid="image-picker-url-input"]') as HTMLInputElement;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      setter?.call(input, HUGE_PNG);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector('[data-testid="image-picker-upload-error"]')?.textContent).toMatch(/Base64/i);
  });

  it("supports migrating raster data URI to Storage and explicitly clearing oversized references", async () => {
    const file = dataUriToImageFile(SMALL_PNG, "test_hero");
    expect(file).not.toBeNull();
    expect(file?.type).toBe("image/png");
    expect(dataUriToImageFile(HUGE_SVG, "bad_svg")).toBeNull();

    const sections = [makeHeroSection({ title: "Atelier", imageUrl: HUGE_PNG })];
    const replaced = replaceOversizedInlineMedia(sections, new Map([[HUGE_PNG, "https://cdn.olmart.dz/hero.png"]]));
    expect(replaced.replacedCount).toBe(1);
    expect((replaced.sections[0].settings as Record<string, unknown>).imageUrl).toBe("https://cdn.olmart.dz/hero.png");

    const cleared = clearOversizedInlineMedia(sections);
    expect(cleared.clearedCount).toBe(1);
    expect((cleared.sections[0].settings as Record<string, unknown>).title).toBe("Atelier");
    expect((cleared.sections[0].settings as Record<string, unknown>).imageUrl).toBe("");

    const onReplaceSections = vi.fn();
    const onUploadMedia = vi.fn().mockResolvedValue({
      id: "studio_migrated",
      url: "https://firebasestorage.googleapis.com/v0/b/olmart/o/hero.png",
      type: "image",
      uploadedAt: "2026-12-26T00:00:00.000Z",
    } satisfies MediaGalleryItem);

    await act(async () => {
      root.render(
        <StudioInlineMediaBanner
          sections={sections}
          onUploadMedia={onUploadMedia}
          onReplaceSections={onReplaceSections}
        />
      );
    });
    expect(container.querySelector('[data-testid="studio-oversized-media-banner"]')).not.toBeNull();

    await act(async () => {
      (container.querySelector('[data-testid="studio-migrate-inline-media-btn"]') as HTMLButtonElement).click();
    });
    expect(onUploadMedia).toHaveBeenCalledTimes(1);
    expect(onReplaceSections).toHaveBeenCalledWith([
      expect.objectContaining({
        settings: expect.objectContaining({
          title: "Atelier",
          imageUrl: "https://firebasestorage.googleapis.com/v0/b/olmart/o/hero.png",
        }),
      }),
    ]);

    onReplaceSections.mockClear();
    await act(async () => {
      (container.querySelector('[data-testid="studio-clear-inline-media-btn"]') as HTMLButtonElement).click();
    });
    await act(async () => {
      (container.querySelector('[data-testid="studio-confirm-clear-inline-media-btn"]') as HTMLButtonElement).click();
    });
    expect(onReplaceSections).toHaveBeenCalledWith([
      expect.objectContaining({
        settings: expect.objectContaining({ title: "Atelier", imageUrl: "" }),
      }),
    ]);
  });
});
