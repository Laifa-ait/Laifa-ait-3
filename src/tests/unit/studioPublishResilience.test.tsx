// @vitest-environment jsdom
import React, { act, useState } from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createRoot, Root } from "react-dom/client";
import { createTimeoutError, fetchWithTimeout } from "../../lib/apiTimeout";
import { withFirestoreDeadline, FirestoreTimeoutError } from "../../utils/firestoreDeadline";
import { apiPut, apiPost, clearCsrfTokenCache } from "../../lib/api";
import { useStudioSaveManager } from "../../pages/Seller/StoreBuilder/hooks/useStudioSaveManager";
import { useStudioPublishActions } from "../../pages/Seller/StoreBuilder/hooks/useStudioPublishActions";
import { MobileStudioBar } from "../../pages/Seller/StoreBuilder/components/studio/MobileStudioBar";
import type { CustomPageSection, StoreLayoutVersion } from "../../domains/seller/customPage.types";

vi.mock("react-hot-toast", () => ({
  toast: { success: vi.fn(), error: vi.fn(), loading: vi.fn(), dismiss: vi.fn() },
}));

vi.mock("../../lib/firebaseAuth", () => ({
  auth: { currentUser: null },
}));

vi.mock("../../lib/appCheck", () => ({
  getAppCheckTokenHeader: vi.fn().mockResolvedValue(null),
}));

const SAMPLE_SECTIONS: CustomPageSection[] = [
  { id: "hero_1", type: "hero_banner", isVisible: true, order: 0, settings: { title: "Atelier Alger" } },
];

const PUBLISHED_SNAPSHOT: StoreLayoutVersion = {
  versionNumber: 6, status: "published", draftRevision: 1031,
  sections: SAMPLE_SECTIONS, updatedAt: "2026-12-14T08:55:00.000Z", publishedAt: "2026-12-14T08:55:00.000Z",
};

function mountNode(node: React.ReactElement): { container: HTMLDivElement; unmount: () => void } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root: Root = createRoot(container);
  act(() => { root.render(node); });
  return { container, unmount: () => { act(() => { root.unmount(); }); container.remove(); } };
}

describe("Studio Publish & Save Pipeline Resilience", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    clearCsrfTokenCache();
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("1. fetchWithTimeout aborts stalled socket and throws 408 TimeoutError", async () => {
    let aborted = false;
    globalThis.fetch = vi.fn((_url, init?: RequestInit) => new Promise<Response>((_res, rej) => {
      init?.signal?.addEventListener("abort", () => { aborted = true; rej(new DOMException("Aborted", "AbortError")); });
    })) as typeof fetch;

    await expect(fetchWithTimeout("/api/v1/seller/studio/layout/publish", { method: "POST" }, 40))
      .rejects.toMatchObject({ name: "TimeoutError", status: 408, isTimeout: true });
    expect(aborted).toBe(true);
  });

  it("2. withFirestoreDeadline rejects hung query with 504 FirestoreTimeoutError", async () => {
    const never = new Promise<string>(() => undefined);
    await expect(withFirestoreDeadline(never, 35, "publishLayout:tx"))
      .rejects.toSatisfy((err: unknown) => err instanceof FirestoreTimeoutError && err.statusCode === 504 && err.code === "FIRESTORE_TIMEOUT");

    const fast = await withFirestoreDeadline(Promise.resolve("ok"), 500, "fastQuery");
    expect(fast).toBe("ok");
  });

  it("3. apiPost does not auto-retry non-idempotent POST on timeout", async () => {
    let postCalls = 0;
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/csrf-token")) {
        return Promise.resolve(new Response(JSON.stringify({ success: true, csrfToken: "tok_1" }), { status: 200, headers: { "content-type": "application/json" } }));
      }
      postCalls += 1;
      return Promise.reject(createTimeoutError("Délai dépassé"));
    }) as typeof fetch;

    await expect(apiPost("/api/v1/seller/studio/layout/publish", { expectedRevision: 1031 }))
      .rejects.toMatchObject({ status: 408, isTimeout: true });
    expect(postCalls).toBe(1);
  });

  it("4. useStudioSaveManager releases lock & drains waiters on 408 timeout so next save succeeds", async () => {
    let putAttempts = 0;
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/csrf-token")) {
        return Promise.resolve(new Response(JSON.stringify({ success: true, csrfToken: "tok_2" }), { status: 200, headers: { "content-type": "application/json" } }));
      }
      putAttempts += 1;
      if (putAttempts === 1) return Promise.reject(createTimeoutError("Délai de réponse dépassé."));
      return Promise.resolve(new Response(JSON.stringify({ success: true, data: { ...PUBLISHED_SNAPSHOT, draftRevision: 1032 } }), { status: 200, headers: { "content-type": "application/json" } }));
    }) as typeof fetch;

    let manager!: ReturnType<typeof useStudioSaveManager>;
    function Harness() {
      manager = useStudioSaveManager({ debounceMs: 50, maxRetries: 3, retryDelayBaseMs: 20, backupKey: "test_resilience_1" });
      return null;
    }
    const mounted = mountNode(<Harness />);

    let firstOutcome: number | null = 999;
    let waiterOutcome: number | null = 999;
    await act(async () => {
      const p1 = manager.saveDraft(SAMPLE_SECTIONS);
      const p2 = manager.saveDraft(SAMPLE_SECTIONS);
      [firstOutcome, waiterOutcome] = await Promise.all([p1, p2]);
    });

    expect(putAttempts).toBe(1);
    expect(firstOutcome).toBeNull();
    expect(waiterOutcome).toBeNull();
    expect(manager.saveStatus).toBe("error");
    expect(manager.lastSaveError).toContain("Délai de réponse dépassé");

    let retryOutcome: number | null = null;
    await act(async () => { retryOutcome = await manager.saveDraft(SAMPLE_SECTIONS); });
    expect(retryOutcome).toBe(1032);
    expect(manager.saveStatus).toBe("saved");
    mounted.unmount();
  });

  it("5. useStudioPublishActions resolves immediately on commit even if background refreshData hangs", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/csrf-token")) {
        return Promise.resolve(new Response(JSON.stringify({ success: true, csrfToken: "tok_3" }), { status: 200, headers: { "content-type": "application/json" } }));
      }
      return Promise.resolve(new Response(JSON.stringify({ success: true, data: PUBLISHED_SNAPSHOT }), { status: 200, headers: { "content-type": "application/json" } }));
    }) as typeof fetch;

    const saveDraft = vi.fn().mockResolvedValue(1031);
    const setPublishedLayout = vi.fn();
    const setSaveStatus = vi.fn();
    const setHasUnsavedChanges = vi.fn();
    const setLastSaveError = vi.fn();
    const clearLocalBackup = vi.fn();
    const hangingRefresh = vi.fn(() => new Promise<void>(() => undefined));

    let actions!: ReturnType<typeof useStudioPublishActions>;
    function Harness() {
      actions = useStudioPublishActions({
        sectionsRef: { current: { sections: SAMPLE_SECTIONS } },
        saveDraft, confirmedServerRevision: 1031, syncServerDraftRevision: vi.fn(),
        setPublishedLayout, setDraftLayout: vi.fn(), setSaveStatus, setHasUnsavedChanges,
        setLastSaveError, clearLocalBackup, pushState: vi.fn(), refreshData: hangingRefresh,
      });
      return null;
    }
    const mounted = mountNode(<Harness />);

    let published = false;
    await act(async () => { published = await actions.publishStudio("Release mobile"); });

    expect(published).toBe(true);
    expect(setPublishedLayout).toHaveBeenCalledWith(PUBLISHED_SNAPSHOT);
    expect(setSaveStatus).toHaveBeenCalledWith("saved");
    expect(setHasUnsavedChanges).toHaveBeenCalledWith(false);
    expect(clearLocalBackup).toHaveBeenCalledTimes(1);
    expect(hangingRefresh).toHaveBeenCalledWith(true, true, { skipCatalogReload: true, silent: true });
    mounted.unmount();
  });

  it("6. MobileStudioBar displays exact server/timeout lastSaveError inside publish modal on failure", async () => {
    function Harness() {
      const [err, setErr] = useState<string | null>(null);
      return (
        <MobileStudioBar
          shopName="Atelier Alger" isPublished versionNumber={5} draftRevision={1031}
          saveStatus={err ? "error" : "saved"} lastSaveError={err}
          mobileColumn="canvas" setMobileColumn={vi.fn()} navMode="sections" onSelectNavMode={vi.fn()}
          sections={SAMPLE_SECTIONS} products={[]}
          onPublish={async () => {
            setErr("Le serveur de base de données met trop de temps à répondre.");
            return false;
          }}
        />
      );
    }
    const mounted = mountNode(<Harness />);

    const openBtn = Array.from(mounted.container.querySelectorAll("button")).find((b) =>
      /Mettre à jour|Publier/i.test(b.textContent || "")
    );
    expect(openBtn).toBeDefined();
    await act(async () => { openBtn?.click(); });
    for (let i = 0; i < 40 && !document.body.querySelector('[data-testid="confirm-publish-btn"]'); i += 1) {
      await act(async () => { await new Promise((r) => setTimeout(r, 15)); });
    }

    const confirmBtn = document.body.querySelector<HTMLButtonElement>('[data-testid="confirm-publish-btn"]');
    expect(confirmBtn).not.toBeNull();
    await act(async () => { confirmBtn?.click(); });

    const errorBanner = document.body.querySelector('[data-testid="publish-modal-error"]');
    expect(errorBanner?.textContent).toContain("Le serveur de base de données met trop de temps à répondre.");
    mounted.unmount();
  });

  it("7. sanity export check keeps apiPut available", () => {
    expect(typeof apiPut).toBe("function");
  });

  it("8. pauses auto-save while publish runs and flushes mid-publish edits after unlock", async () => {
    const draftCalls: number[] = [];
    let publishResolve!: (r: Response) => void;
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/csrf-token")) return Promise.resolve(new Response(JSON.stringify({ success: true, csrfToken: "tok_lock" }), { status: 200, headers: { "content-type": "application/json" } }));
      if (url.includes("/layout/draft")) {
        draftCalls.push(Date.now());
        return Promise.resolve(new Response(JSON.stringify({ success: true, data: { ...PUBLISHED_SNAPSHOT, status: "draft", draftRevision: 1031 + draftCalls.length } }), { status: 200, headers: { "content-type": "application/json" } }));
      }
      return new Promise<Response>((resolve) => { publishResolve = resolve; });
    }) as typeof fetch;
    let manager!: ReturnType<typeof useStudioSaveManager>; let actions!: ReturnType<typeof useStudioPublishActions>;
    function Harness() {
      manager = useStudioSaveManager({ debounceMs: 30, maxRetries: 1, backupKey: "test_lock_1" });
      actions = useStudioPublishActions({
        sectionsRef: { current: { sections: SAMPLE_SECTIONS } }, saveDraft: manager.saveDraft, confirmedServerRevision: 1031,
        syncServerDraftRevision: manager.syncServerDraftRevision, setPublishedLayout: vi.fn(), setDraftLayout: vi.fn(),
        setSaveStatus: manager.setSaveStatus, setHasUnsavedChanges: manager.setHasUnsavedChanges, setLastSaveError: manager.setLastSaveError,
        clearLocalBackup: manager.clearLocalBackup, cancelPendingAutoSave: manager.cancelPendingAutoSave,
        setExternalWriteLock: manager.setExternalWriteLock, hasPendingOrInFlightSave: manager.hasPendingOrInFlightSave,
        pushState: vi.fn(), refreshData: vi.fn().mockResolvedValue(undefined),
      });
      return null;
    }
    const mounted = mountNode(<Harness />);
    let publishPromise!: Promise<boolean>;
    await act(async () => { publishPromise = actions.publishStudio("Test lock"); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(draftCalls.length).toBe(1);
    await act(async () => { manager.triggerAutoSave([{ ...SAMPLE_SECTIONS[0], settings: { title: "Mid-publish edit" } }]); });
    await act(async () => { await new Promise((r) => setTimeout(r, 70)); });
    expect(draftCalls.length).toBe(1);
    await act(async () => { publishResolve(new Response(JSON.stringify({ success: true, data: PUBLISHED_SNAPSHOT }), { status: 200, headers: { "content-type": "application/json" } })); expect(await publishPromise).toBe(true); });
    await act(async () => { await new Promise((r) => setTimeout(r, 70)); });
    expect(draftCalls.length).toBe(2);
    mounted.unmount();
  });
});
