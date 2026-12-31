import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { CustomPageSection } from "../../domains/seller/customPage.types";

const runTransactionMock = vi.fn();
const invalidateCacheMock = vi.fn();
const getMock = vi.fn();
const whereMock = vi.fn();

vi.mock("../../config/firebase-admin", () => ({
  db: {
    collection: (name: string) => {
      if (name === "products") {
        return { where: (...args: unknown[]) => whereMock(...args) };
      }
      return {
        doc: (id: string) => ({
          path: `${name}/${id}`,
          get: () => getMock(name, id),
        }),
      };
    },
    runTransaction: (...args: unknown[]) => runTransactionMock(...args),
  },
  admin: {
    firestore: {
      FieldPath: { documentId: () => "__name__" },
      FieldValue: { serverTimestamp: () => "SERVER_TS" },
    },
  },
}));

vi.mock("../../domains/seller/services/storePublic.service", () => ({
  StorePublicService: { fetchSellerPublicProductsPaginated: vi.fn() },
  invalidatePublicStorefrontCache: (...args: unknown[]) => invalidateCacheMock(...args),
}));

vi.mock("../../utils/logger", () => ({
  safeLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { StoreLayoutService } from "../../domains/seller/services/storeLayout.service";
import { STUDIO_DRAFT_MERGE_FIELDS, STUDIO_TX_MAX_ATTEMPTS } from "../../domains/seller/services/storeLayout.tx";
import { FirestoreTimeoutError } from "../../utils/firestoreDeadline";

const SAMPLE_SECTION: CustomPageSection = {
  id: "hero_1",
  type: "hero_banner",
  isVisible: true,
  order: 0,
  settings: { title: "Atelier Alger", subtitle: "Mode" },
  styles: {},
};

describe("StoreLayoutService saveDraftLayout resilience", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    whereMock.mockReturnValue({ get: async () => ({ docs: [] }) });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("caps runTransaction maxAttempts, uses mergeFields, and invalidates cache only after commit", async () => {
    const events: string[] = [];
    const setMock = vi.fn(() => { events.push("tx.set"); });
    invalidateCacheMock.mockImplementation(() => { events.push("cache.invalidate"); });

    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>, opts?: { maxAttempts?: number }) => {
      expect(opts?.maxAttempts).toBe(STUDIO_TX_MAX_ATTEMPTS);
      const tx = {
        get: async () => ({ exists: true, data: () => ({ currentVersion: 2, draft: { draftRevision: 5, sections: [] } }) }),
        set: setMock,
      };
      const res = await cb(tx);
      events.push("tx.committed");
      return res;
    });

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], { expectedRevision: 5 });

    expect(saved.draftRevision).toBe(6);
    expect(setMock).toHaveBeenCalledTimes(1);
    const setCalls = setMock.mock.calls as unknown[][];
    expect(setCalls[0]?.[2]).toEqual({ mergeFields: [...STUDIO_DRAFT_MERGE_FIELDS] });
    expect(events).toEqual(["tx.set", "tx.committed", "cache.invalidate"]);
  });

  it("skips cache invalidation when draft content is unchanged (no-op save)", async () => {
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      const tx = {
        get: async () => ({
          exists: true,
          data: () => ({ currentVersion: 1, draft: { draftRevision: 3, sections: [SAMPLE_SECTION], status: "draft", updatedAt: "2026-12-21T00:00:00.000Z" } }),
        }),
        set: vi.fn(),
      };
      return await cb(tx);
    });

    const res = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], { expectedRevision: 3 });
    expect(res.draftRevision).toBe(3);
    expect(invalidateCacheMock).not.toHaveBeenCalled();
  });

  it("does not invalidate cache when transaction fails", async () => {
    runTransactionMock.mockRejectedValue(new FirestoreTimeoutError("studio.saveDraft", 15_000));

    await expect(StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION])).rejects.toBeInstanceOf(
      FirestoreTimeoutError
    );
    expect(invalidateCacheMock).not.toHaveBeenCalled();
  });

  it("bounds product ownership check with a deadline", async () => {
    vi.useFakeTimers();
    whereMock.mockReturnValue({ get: () => new Promise(() => undefined) });
    const sectionWithProduct: CustomPageSection = {
      ...SAMPLE_SECTION,
      type: "featured_products",
      settings: { title: "Sélection", productIds: ["prod_hung"] },
    };

    const promise = StoreLayoutService.saveDraftLayout("seller_1", [sectionWithProduct]).then(
      () => null,
      (err: unknown) => err
    );
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await promise).toMatchObject({
      name: "FirestoreTimeoutError",
      code: "FIRESTORE_TIMEOUT",
      statusCode: 504,
    });
    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("skips write when Firestore returns identical draft objects with different key order", async () => {
    const setMock = vi.fn();
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      const reorderedSection = {
        styles: {},
        settings: { subtitle: "Mode", title: "Atelier Alger" },
        order: 0,
        isVisible: true,
        type: "hero_banner",
        id: "hero_1",
      };
      const tx = {
        get: async () => ({
          exists: true,
          data: () => ({ currentVersion: 1, draft: { draftRevision: 4, sections: [reorderedSection], status: "draft", updatedAt: "2026-12-21T00:00:00.000Z" } }),
        }),
        set: setMock,
      };
      return await cb(tx);
    });

    const res = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], { expectedRevision: 4 });
    expect(res.draftRevision).toBe(4);
    expect(setMock).not.toHaveBeenCalled();
    expect(invalidateCacheMock).not.toHaveBeenCalled();
  });

  it("aborts timed-out first transaction callback to prevent zombie writes and retries once cleanly", async () => {
    vi.useFakeTimers();
    const { runStudioTransaction } = await import("../../domains/seller/services/storeLayout.tx");
    let firstAbortedAfterResume = false;
    let firstThrewTimeout = false;
    let resolveFirstCallback!: () => void;
    const firstCallbackSettled = new Promise<void>((resolve) => { resolveFirstCallback = resolve; });
    let callCount = 0;

    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      callCount += 1;
      const attemptNum = callCount;
      try {
        return await cb({
          get: async () => {
            if (attemptNum === 1) {
              await new Promise((resolve) => setTimeout(resolve, 120));
            }
            return { exists: true, data: () => ({}) };
          },
          set: vi.fn(),
        });
      } catch (err) {
        if (attemptNum === 1 && err instanceof FirestoreTimeoutError) firstThrewTimeout = true;
        throw err;
      } finally {
        if (attemptNum === 1) resolveFirstCallback();
      }
    });

    const promise = runStudioTransaction(
      "studio.saveDraft",
      "seller_1",
      async (t, tx) => {
        const myCall = callCount;
        await (t as unknown as { get: () => Promise<unknown> }).get();
        if (myCall === 1) firstAbortedAfterResume = tx.isAborted();
        tx.assertActive();
        return "saved-on-retry";
      },
      { retryOnTimeout: true, attemptTimeoutMs: 40, timeoutMs: 2_500 }
    );

    await vi.advanceTimersByTimeAsync(200);
    const result = await promise;
    await firstCallbackSettled;
    expect(result).toBe("saved-on-retry");
    expect(callCount).toBe(2);
    expect(firstAbortedAfterResume).toBe(true);
    expect(firstThrewTimeout).toBe(true);
  });

  it("fails fast without opening a transaction when draft payload exceeds MAX_DRAFT_PAYLOAD_BYTES", async () => {
    const hugeSection: CustomPageSection = {
      ...SAMPLE_SECTION,
      settings: { title: "A".repeat(820_000) },
    };

    await expect(StoreLayoutService.saveDraftLayout("seller_1", [hugeSection])).rejects.toThrow(
      /taille maximale autorisée/i
    );
    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("saves draft cleanly to store_layout_drafts even when legacy published exceeds 520 KB", async () => {
    const setMock = vi.fn();
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      const tx = {
        get: async (ref: { path: string }) => {
          if (ref.path.startsWith("store_layout_drafts/")) return { exists: false, data: () => undefined };
          return {
            exists: true,
            data: () => ({
              currentVersion: 2,
              draft: { draftRevision: 1, sections: [] },
              published: { versionNumber: 2, sections: [{ ...SAMPLE_SECTION, settings: { title: "P".repeat(520_000) } }] },
            }),
          };
        },
        set: setMock,
      };
      return await cb(tx);
    });
    const bigDraft: CustomPageSection = { ...SAMPLE_SECTION, settings: { title: "D".repeat(460_000) } };

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [bigDraft]);
    expect(saved.draftRevision).toBe(2);
    expect(setMock).toHaveBeenCalledTimes(1);
    expect((setMock.mock.calls[0]?.[0] as { path: string }).path).toBe("store_layout_drafts/seller_1");
    expect(invalidateCacheMock).toHaveBeenCalledTimes(1);
  });

  it("never launches an overlapping retry when timeout occurs during phase=commit", async () => {
    vi.useFakeTimers();
    const { runStudioTransaction, prepareDraftPayload } = await import("../../domains/seller/services/storeLayout.tx");
    let callCount = 0;

    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      callCount += 1;
      await cb({ get: async () => ({ exists: true, data: () => ({}) }), set: vi.fn() });
      return await new Promise(() => undefined); // simulate stalled commit RPC
    });

    const promise = runStudioTransaction(
      "studio.saveDraft",
      "seller_1",
      async (_t, tx) => {
        tx.setPhase("write");
        return "queued";
      },
      { retryOnTimeout: true, attemptTimeoutMs: 30, timeoutMs: 2_500 }
    ).then(
      () => null,
      (err: unknown) => err
    );
    await vi.advanceTimersByTimeAsync(2_600);
    expect(await promise).toBeInstanceOf(FirestoreTimeoutError);

    expect(callCount).toBe(1);

    const diag = prepareDraftPayload(
      [{ id: "h1", type: "hero_banner", settings: { imageUrl: "data:image/png;base64,AAAA" } }],
      undefined
    );
    expect(diag.hasInlineDataUri).toBe(true);
    expect(diag.largestSectionType).toBe("hero_banner");
    expect(diag.largestSectionBytes).toBeGreaterThan(0);
  });

  it("preserves existing draft.puckData and puckSchemaVersion when omitted from saveDraftLayout", async () => {
    const existingPuck = {
      root: { props: { title: "Ma Boutique", schemaVersion: 3 } },
      content: [{ type: "HeadingBlock", props: { id: "h_1", text: "Bienvenue" } }],
    };
    const setMock = vi.fn();
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      const tx = {
        get: async () => ({
          exists: true,
          data: () => ({
            currentVersion: 1,
            draft: {
              draftRevision: 2,
              sections: [],
              puckData: existingPuck,
              puckSchemaVersion: 3,
              status: "draft",
              updatedAt: "2026-12-26T00:00:00.000Z",
            },
          }),
        }),
        set: setMock,
      };
      return await cb(tx);
    });

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], {
      expectedRevision: 2,
    });

    expect(saved.draftRevision).toBe(3);
    expect(saved.puckData).toEqual(existingPuck);
    expect(saved.puckSchemaVersion).toBe(3);
  });
});
