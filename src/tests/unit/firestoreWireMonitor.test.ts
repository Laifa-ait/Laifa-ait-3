import { describe, it, expect, vi, beforeEach } from "vitest";

const runTransactionMock = vi.fn();
const warnMock = vi.fn();

vi.mock("../../config/firebase-admin", () => ({
  db: { runTransaction: (...args: unknown[]) => runTransactionMock(...args) },
}));

vi.mock("../../utils/logger", () => ({
  safeLogger: { info: vi.fn(), warn: (...args: unknown[]) => warnMock(...args), error: vi.fn(), debug: vi.fn() },
}));

import {
  clearFirestoreWireEventsForTesting,
  getRecentFirestoreWireError,
  initFirestoreWireMonitor,
  parseFirestoreWireLine,
} from "../../utils/firestoreWireMonitor";
import { runStudioTransaction } from "../../domains/seller/services/storeLayout.tx";

vi.mock("firebase-admin/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase-admin/firestore")>();
  return {
    ...actual,
    setLogFunction: (fn: (msg: string) => void) => {
      (globalThis as Record<string, unknown>).__testFirestoreLogFn = fn;
    },
  };
});

describe("firestoreWireMonitor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearFirestoreWireEventsForTesting();
  });

  it("ignores normal request/response chatter to avoid logging payloads or PII", () => {
    expect(
      parseFirestoreWireLine('Firestore (7.11.6) 2026-12-26T23:00:00Z tag1 [Firestore.request]: Sending request: {"email":"a@b.com"}')
    ).toBeNull();
    expect(
      parseFirestoreWireLine('Firestore (7.11.6) 2026-12-26T23:00:00Z tag1 [Firestore.request]: Received response: {"ok":true}')
    ).toBeNull();
  });

  it("extracts gRPC code 8 quota exhaustion and strips JSON payloads", () => {
    const event = parseFirestoreWireLine(
      'Firestore (7.11.6) 2026-12-26T23:00:00Z tx9 [Firestore.request]: Received error: Error: 8 RESOURCE_EXHAUSTED: Quota exceeded for metric write units {"secret":"data"}'
    );
    expect(event).not.toBeNull();
    expect(event?.requestTag).toBe("tx9");
    expect(event?.method).toBe("Firestore.request");
    expect(event?.code).toBe(8);
    expect(event?.isQuotaError).toBe(true);
    expect(event?.summary).not.toContain("secret");
  });

  it("maps silent commit-phase RESOURCE_EXHAUSTED retries to code 8 instead of masking as 504 timeout", async () => {
    initFirestoreWireMonitor();
    const logFn = (globalThis as Record<string, unknown>).__testFirestoreLogFn as (msg: string) => void;
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      await cb({ get: async () => ({ exists: true, data: () => ({}) }), set: vi.fn() });
      logFn('Firestore (7.11.6) 2026-12-26T23:00:00Z tx42 [Firestore.request]: Received error: Error: 8 RESOURCE_EXHAUSTED: Quota exceeded');
      return new Promise(() => undefined);
    });

    await expect(
      runStudioTransaction(
        "studio.saveDraft",
        "seller_1",
        async (_t, tx) => {
          tx.setPhase("write");
          return "stalled";
        },
        { retryOnTimeout: true, attemptTimeoutMs: 30, timeoutMs: 80 }
      )
    ).rejects.toMatchObject({
      code: 8,
      message: expect.stringContaining("RESOURCE_EXHAUSTED"),
    });

    const recent = getRecentFirestoreWireError(0);
    expect(recent?.isQuotaError).toBe(true);
    const txWarn = warnMock.mock.calls.find(([msg]) => String(msg).includes("Transaction failed"));
    expect(txWarn?.[1]).toMatchObject({ wireError: { code: 8, isQuotaError: true } });
  });
});
