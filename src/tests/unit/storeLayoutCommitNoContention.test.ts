import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const runTransactionMock = vi.fn();
const warnMock = vi.fn();

vi.mock("../../config/firebase-admin", () => ({
  db: {
    runTransaction: (...args: unknown[]) => runTransactionMock(...args),
  },
}));

vi.mock("../../utils/logger", () => ({
  safeLogger: { info: vi.fn(), warn: (...args: unknown[]) => warnMock(...args), error: vi.fn(), debug: vi.fn() },
}));

import { runStudioTransaction, prepareDraftPayload } from "../../domains/seller/services/storeLayout.tx";
import { inspectDraftPayloadBloat } from "../../domains/seller/services/storeLayout.diagnostics";
import { FirestoreTimeoutError } from "../../utils/firestoreDeadline";

describe("StoreLayout commit contention guard & payload diagnostics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("extends timer during commit phase instead of launching a competing second transaction", async () => {
    vi.useFakeTimers();
    let callCount = 0;
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      callCount += 1;
      const value = await cb({ get: async () => ({ exists: true, data: () => ({}) }), set: vi.fn() });
      // Simulate slow Firestore commit RPC that completes after attemptTimeoutMs (50ms) but before timeoutMs (1500ms)
      await new Promise((resolve) => setTimeout(resolve, 120));
      return value;
    });

    const promise = runStudioTransaction(
      "studio.saveDraft",
      "seller_1",
      async (_t, tx) => {
        tx.setPhase("read");
        tx.setPhase("write");
        return "committed-once";
      },
      { retryOnTimeout: true, attemptTimeoutMs: 50, timeoutMs: 1_500 }
    );
    await vi.advanceTimersByTimeAsync(120);
    const result = await promise;

    expect(result).toBe("committed-once");
    expect(callCount).toBe(1);
    expect(
      warnMock.mock.calls.some(([msg]) => String(msg).includes("retrying once"))
    ).toBe(false);
  });

  it("times out cleanly without spawning a second transaction when commit hangs past total deadline", async () => {
    vi.useFakeTimers();
    let callCount = 0;
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      callCount += 1;
      await cb({ get: async () => ({ exists: true, data: () => ({}) }), set: vi.fn() });
      return new Promise(() => undefined);
    });

    const promise = runStudioTransaction(
      "studio.saveDraft",
      "seller_1",
      async (_t, tx) => {
        tx.setPhase("write");
        return "never";
      },
      { retryOnTimeout: true, attemptTimeoutMs: 40, timeoutMs: 700 }
    ).then(
      () => null,
      (err: unknown) => err
    );
    await vi.advanceTimersByTimeAsync(750);
    expect(await promise).toBeInstanceOf(FirestoreTimeoutError);

    expect(callCount).toBe(1);
  });

  it("reports non-sensitive diagnostics when sections diverge sharply from puckBytes", () => {
    const fakeDataUri = `data:image/jpeg;base64,${"A".repeat(60_000)}`;
    const sections = [
      { id: "sec_hero", type: "hero_banner", settings: { title: "Atelier", imageUrl: fakeDataUri } },
      { id: "sec_grid", type: "product_grid", settings: { title: "Produits" } },
    ];
    const puck = { root: { props: { title: "Atelier" } }, content: [] };

    const prepared = prepareDraftPayload(sections, puck);
    expect(prepared.payloadDiag).not.toBeNull();
    expect(prepared.payloadDiag?.topSectionId).toBe("sec_hero");
    expect(prepared.payloadDiag?.topSectionType).toBe("hero_banner");
    expect(prepared.payloadDiag?.topFieldPath).toBe("sec_hero.settings.imageUrl");
    expect(prepared.payloadDiag?.inlineDataUriCount).toBe(1);
    expect(prepared.payloadDiag?.inlineDataUriBytes).toBeGreaterThan(60_000);
    expect(JSON.stringify(prepared.payloadDiag)).not.toContain("AAAA");
  });

  it("returns null diagnostics for normal-sized balanced payloads", () => {
    expect(inspectDraftPayloadBloat([{ id: "s1", type: "hero_banner" }], 12_000, 12_500)).toBeNull();
  });

  it("logs late Firestore rejections with error code after timeout instead of swallowing them", async () => {
    vi.useFakeTimers();
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      await cb({ get: async () => ({ exists: true, data: () => ({}) }), set: vi.fn() });
      await new Promise((resolve) => setTimeout(resolve, 140));
      const err = Object.assign(new Error("ABORTED: lock contention"), { code: 10 });
      throw err;
    });

    const promise = runStudioTransaction(
      "studio.saveDraft",
      "seller_1",
      async (_t, tx) => {
        tx.setPhase("write");
        tx.setMeta?.({ docExists: true, readMs: 12, currentDraftBytes: 12000, publishedBytes: 0, changed: true });
        return "late-fail";
      },
      { retryOnTimeout: true, attemptTimeoutMs: 25, timeoutMs: 80 }
    ).then(
      () => null,
      (err: unknown) => err
    );

    await vi.advanceTimersByTimeAsync(160);
    expect(await promise).toBeInstanceOf(FirestoreTimeoutError);
    const lateCall = warnMock.mock.calls.find(([msg]) =>
      String(msg).includes("Late transaction rejected after timeout")
    );
    expect(lateCall).toBeDefined();
    expect(lateCall?.[1]).toMatchObject({
      sellerId: "seller_1",
      phase: "commit",
      code: 10,
      docExists: true,
      readMs: 12,
      currentDraftBytes: 12000,
      changed: true,
    });
  });

  it("defaults Firestore transport to native gRPC and reports inline media bloat in published snapshots", async () => {
    const { resolveFirestorePreferRest } = await import("../../config/firestoreDatabase");
    const { measureLayoutDocMetrics } = await import("../../domains/seller/services/storeLayout.diagnostics");

    expect(resolveFirestorePreferRest(false, undefined)).toBe(false);
    expect(resolveFirestorePreferRest(false, "false")).toBe(false);
    expect(resolveFirestorePreferRest(false, "true")).toBe(true);
    expect(resolveFirestorePreferRest(true, "true")).toBe(false);

    const bigPublished = {
      sections: [{ id: "h1", type: "hero_banner", settings: { imageUrl: `data:image/png;base64,${"B".repeat(130_000)}` } }],
    };
    const metrics = measureLayoutDocMetrics(true, 174, { draft: { sections: [] }, published: bigPublished }, 1296);
    expect(metrics).toMatchObject({
      docExists: true,
      readMs: 174,
      currentDraftRev: 1296,
      publishedInlineDataUriCount: 1,
    });
    expect(Number(metrics.publishedInlineDataUriBytes)).toBeGreaterThan(130_000);
  });
});
