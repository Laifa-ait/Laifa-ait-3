// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { saveDraftLayoutSchema, storeConfigSchema } from "../../domains/seller/validators/storeLayout.schema";
import { useStudioCustomPageAutoSave, useStudioLiveConfigSync } from "../../pages/Seller/StoreBuilder/hooks/useStudioCustomPageAutoSave";
import { useStudioMediaManager } from "../../pages/Seller/StoreBuilder/hooks/useStudioMediaManager";
import { MobileStudioHeader } from "../../pages/Seller/StoreBuilder/components/studio/MobileStudioHeader";
import { StudioTopBarRightActions } from "../../pages/Seller/StoreBuilder/components/studio/StudioTopBarRightActions";
import type { MediaGalleryItem, StoreConfig, StoreCustomPageItem } from "../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

const apiPutMock = vi.fn();
const uploadFileStrictMock = vi.fn();
const deleteStorageFileMock = vi.fn();
const validateMediaFileMock = vi.fn();
const optimizeImageMock = vi.fn();

vi.mock("../../lib/api", () => ({ apiPut: (...args: unknown[]) => apiPutMock(...args) }));
vi.mock("../../services/storage.service", () => ({
  uploadFileStrictWithProgress: (...args: unknown[]) => uploadFileStrictMock(...args),
  deleteStorageFile: (...args: unknown[]) => deleteStorageFileMock(...args),
}));
vi.mock("../../pages/Seller/StoreBuilder/utils/studioMediaValidation", () => ({
  isSystemOrCatalogMedia: (id: string) => id.startsWith("catalog_") || id.startsWith("sys_"),
  validateMediaFile: (...args: unknown[]) => validateMediaFileMock(...args),
  optimizeImageFileAndReadDimensions: (...args: unknown[]) => optimizeImageMock(...args),
}));
vi.mock("react-hot-toast", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mountHarness<TProps, TResult>(hook: (p: TProps) => TResult, initialProps: TProps) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root: Root = createRoot(container);
  const state = { current: undefined as unknown as TResult };
  const Harness: React.FC<{ p: TProps }> = ({ p }) => { state.current = hook(p); return null; };
  act(() => { root.render(<Harness p={initialProps} />); });
  return {
    result: state,
    rerender: (nextProps: TProps) => act(() => { root.render(<Harness p={nextProps} />); }),
    unmount: () => { act(() => { root.unmount(); }); container.remove(); },
  };
}

describe("Studio Saving Audit — Validators, Auto-save, Media Queue & Conflict UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiPutMock.mockResolvedValue({ success: true, data: { shopName: "Atelier Test", wilaya: "Alger" } });
    deleteStorageFileMock.mockResolvedValue(undefined);
    validateMediaFileMock.mockResolvedValue({ kind: "image", mimeType: "image/webp", extension: "webp" });
    optimizeImageMock.mockResolvedValue({
      blob: new Blob(["img"], { type: "image/webp" }), mimeType: "image/webp", width: 1200, height: 800,
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("accepts transparent CSS token, promo overlayOpacity 100, and xl/2xl featured category radius", () => {
    const validDraft = saveDraftLayoutSchema.safeParse({
      sections: [
        { id: "hero-1", type: "hero_banner", settings: { title: "Hero", ctaBgColor: "TRANSPARENT" }, styles: { backgroundColor: "transparent", textColor: "#111827" }, isVisible: true, order: 0 },
        { id: "promo-1", type: "promo_carousel", settings: { overlayOpacity: 100, slides: [{ id: "s1", imageUrl: "https://cdn.olmart.dz/a.webp", overlayOpacity: 100 }] }, isVisible: true, order: 1 },
        { id: "cat-1", type: "featured_categories", settings: { borderRadius: "xl", categories: [] }, isVisible: true, order: 2 },
      ],
    });
    expect(validDraft.success).toBe(true);
    if (validDraft.success) {
      expect(validDraft.data.sections[0].styles?.backgroundColor).toBe("transparent");
      if (validDraft.data.sections[0].type === "hero_banner") expect(validDraft.data.sections[0].settings.ctaBgColor).toBe("transparent");
    }
    expect(storeConfigSchema.safeParse({ theme: { primaryColor: "javascript:alert(1)" } }).success).toBe(false);
  });

  it("debounces custom-page Puck auto-save and protects against tab close when pending", async () => {
    vi.useFakeTimers();
    const persistCustomPages = vi.fn().mockResolvedValue(undefined);
    const samplePages: StoreCustomPageItem[] = [{ id: "cp-1", title: "Ramadan", slug: "ramadan", updatedAt: "2026-12-13T10:00:00.000Z" }];
    const harness = mountHarness(
      (p: { pages?: StoreCustomPageItem[]; pending: boolean }) =>
        useStudioCustomPageAutoSave({ pendingCustomPages: p.pages, hasPendingConfigChanges: p.pending, debounceMs: 1200, persistCustomPages }),
      { pages: samplePages, pending: true }
    );

    const beforeUnloadEvt = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(beforeUnloadEvt);
    expect(beforeUnloadEvt.defaultPrevented).toBe(true);

    await act(async () => { vi.advanceTimersByTime(1199); });
    expect(persistCustomPages).not.toHaveBeenCalled();

    await act(async () => { vi.advanceTimersByTime(5); });
    expect(persistCustomPages).toHaveBeenCalledTimes(1);
    expect(persistCustomPages).toHaveBeenCalledWith(samplePages);

    harness.rerender({ pages: [{ id: "cp-1", title: "Ramadan V2", slug: "ramadan", updatedAt: "2026-12-13T10:05:00.000Z" }], pending: true });
    act(() => { harness.result.current.cancelPendingCustomPageAutoSave(); });
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(persistCustomPages).toHaveBeenCalledTimes(1);
    harness.unmount();
  });

  it("serializes parallel media uploads so both items survive in Firestore without clobbering", async () => {
    let galleryState: MediaGalleryItem[] = [];
    const setMediaGallery: React.Dispatch<React.SetStateAction<MediaGalleryItem[]>> = vi.fn((u) => {
      galleryState = typeof u === "function" ? u(galleryState) : u;
    });
    const setStoreConfig: React.Dispatch<React.SetStateAction<StoreConfig | null>> = vi.fn();

    let callIdx = 0;
    uploadFileStrictMock.mockImplementation(async (path: string) => `https://storage.olmart.dz/${path}`);
    apiPutMock.mockImplementation(async (_url: string, body: { mediaGallery: MediaGalleryItem[] }) => {
      callIdx += 1;
      await new Promise((r) => setTimeout(r, callIdx === 1 ? 25 : 5));
      return { success: true, data: { shopName: "Atelier", wilaya: "Alger", mediaGallery: body.mediaGallery } };
    });

    const harness = mountHarness(
      () => useStudioMediaManager({ userId: "seller-42", mediaGallery: galleryState, setMediaGallery, setStoreConfig }),
      undefined
    );

    await act(async () => {
      await Promise.all([
        harness.result.current.uploadMedia(new File(["aaa"], "banner-a.webp", { type: "image/webp" }), { folder: "banners" }),
        harness.result.current.uploadMedia(new File(["bbb"], "banner-b.webp", { type: "image/webp" }), { folder: "banners" }),
      ]);
    });

    expect(apiPutMock).toHaveBeenCalledTimes(2);
    const secondPutPayload = apiPutMock.mock.calls[1][1] as { mediaGallery: MediaGalleryItem[] };
    expect(secondPutPayload.mediaGallery).toHaveLength(2);
    expect(galleryState).toHaveLength(2);
    harness.unmount();
  });

  it("focuses the conflict banner instead of re-sending onSaveDraft when clicking Conflit", () => {
    const onSaveDraft = vi.fn();
    const scrollIntoViewMock = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <MemoryRouter>
          <div>
            <div data-testid="studio-conflict-banner"><button type="button">Charger serveur</button></div>
            <MobileStudioHeader saveStatus="conflict" onSaveDraft={onSaveDraft} onPublish={vi.fn()} />
            <StudioTopBarRightActions saveStatus="conflict" isPublished={false} onSaveDraft={onSaveDraft} onOpenPublishModal={vi.fn()} />
          </div>
        </MemoryRouter>
      );
    });

    const bannerEl = container.querySelector('[data-testid="studio-conflict-banner"]') as HTMLElement;
    bannerEl.scrollIntoView = scrollIntoViewMock;

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="mobile-save-status-conflict"]')?.click();
      container.querySelector<HTMLButtonElement>('[data-testid="topbar-save-status-conflict"]')?.click();
    });

    expect(onSaveDraft).not.toHaveBeenCalled();
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(2);
    act(() => { root.unmount(); });
  });

  it("marks effectiveSaveStatus as unsaved from idle on config patch and preserves customPages on undo reset", () => {
    const saveStoreConfig = vi.fn().mockResolvedValue(undefined);
    const baseConfig: StoreConfig = {
      sellerId: "seller-42", shopName: "Atelier Initial", shopSlug: "atelier-initial", wilaya: "Alger",
      theme: DEFAULT_MODERN_THEME, updatedAt: "2026-12-13T10:00:00.000Z",
      customPages: [{ id: "cp-1", title: "Soldes", slug: "soldes", updatedAt: "2026-12-13T10:00:00.000Z" }],
    };

    const harness = mountHarness(
      () => useStudioLiveConfigSync({ saveStatus: "idle", storeConfig: baseConfig, activeCustomPageId: "cp-1", saveStoreConfig }),
      undefined
    );

    expect(harness.result.current.effectiveSaveStatus).toBe("idle");
    act(() => { harness.result.current.handleLiveStorePatch({ shopName: "Atelier Modifié" }); });
    expect(harness.result.current.effectiveSaveStatus).toBe("unsaved");

    act(() => {
      harness.result.current.handleCustomPagePuckChange({ root: { props: { title: "Soldes" } }, content: [] });
    });
    act(() => { harness.result.current.resetTransientPatch(); });
    expect(harness.result.current.effectiveStoreConfig?.customPages?.[0]?.puckSchemaVersion).toBe(3);
    harness.unmount();
  });
});
