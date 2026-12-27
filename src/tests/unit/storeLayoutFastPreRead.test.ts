import { describe, it, expect, vi, beforeEach } from "vitest";
import type { CustomPageSection } from "../../domains/seller/customPage.types";

const runTransactionMock = vi.fn();
const invalidateCacheMock = vi.fn();
const getMock = vi.fn();
const whereMock = vi.fn();
const infoMock = vi.fn();

vi.mock("../../config/firebase-admin", () => ({
  getFirestoreTransportMode: () => "grpc",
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
  safeLogger: { info: (...args: unknown[]) => infoMock(...args), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { StoreLayoutService } from "../../domains/seller/services/storeLayout.service";

const SAMPLE_SECTION: CustomPageSection = {
  id: "hero_1",
  type: "hero_banner",
  isVisible: true,
  order: 0,
  settings: { title: "Atelier Alger", subtitle: "Mode" },
  styles: {},
};

describe("StoreLayoutService saveDraftLayout fast pre-read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    whereMock.mockReturnValue({ get: async () => ({ docs: [] }) });
  });

  it("returns unchanged draft immediately without opening a read-write transaction or commit RPC", async () => {
    getMock.mockResolvedValue({
      exists: true,
      data: () => ({
        currentVersion: 2,
        draft: {
          versionNumber: 2,
          draftRevision: 1296,
          sections: [SAMPLE_SECTION],
          status: "draft",
          updatedAt: "2026-12-26T10:00:00.000Z",
        },
        published: { versionNumber: 2, sections: [] },
      }),
    });

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], {
      expectedRevision: 1295, // simulates retry after a previous timed-out save already committed
    });

    expect(saved.draftRevision).toBe(1296);
    expect(runTransactionMock).not.toHaveBeenCalled();
    expect(invalidateCacheMock).not.toHaveBeenCalled();
    expect(infoMock).toHaveBeenCalledWith(
      expect.stringContaining("No-op draft save skipped before transaction"),
      expect.objectContaining({ sellerId: "seller_1", currentDraftRev: 1296, changed: false })
    );
  });

  it("rejects stale expectedRevision during pre-read without opening a read-write transaction", async () => {
    getMock.mockResolvedValue({
      exists: true,
      data: () => ({
        currentVersion: 2,
        draft: {
          versionNumber: 2,
          draftRevision: 1297,
          sections: [{ ...SAMPLE_SECTION, settings: { title: "Nouvelle version" } }],
          status: "draft",
          updatedAt: "2026-12-26T10:05:00.000Z",
        },
      }),
    });

    await expect(
      StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], { expectedRevision: 1296 })
    ).rejects.toThrow(/CONFLICT_NEWER_VERSION/);

    expect(runTransactionMock).not.toHaveBeenCalled();
    expect(invalidateCacheMock).not.toHaveBeenCalled();
  });

  it("proceeds to ACID transaction on store_layout_drafts without reading bloated store_layouts when dedicated draft exists", async () => {
    const setMock = vi.fn();
    getMock.mockImplementation(async (name: string) => {
      if (name === "store_layout_drafts") {
        return {
          exists: true,
          data: () => ({
            sellerId: "seller_1",
            draft: { draftRevision: 1296, sections: [], status: "draft", updatedAt: "2026-12-26T10:00:00.000Z" },
          }),
        };
      }
      return { exists: false, data: () => undefined };
    });
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) =>
      cb({
        get: async (ref: { path: string }) => {
          if (ref.path.startsWith("store_layout_drafts/")) {
            return {
              exists: true,
              data: () => ({
                sellerId: "seller_1",
                draft: { draftRevision: 1296, sections: [], status: "draft", updatedAt: "2026-12-26T10:00:00.000Z" },
              }),
            };
          }
          throw new Error(`Unexpected read of ${ref.path}`);
        },
        set: setMock,
      })
    );

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], {
      expectedRevision: 1296,
    });

    expect(saved.draftRevision).toBe(1297);
    expect(runTransactionMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock.mock.calls[0]?.[0]?.path).toBe("store_layout_drafts/seller_1");
    expect(invalidateCacheMock).toHaveBeenCalledTimes(1);
  });

  it("skips non-transactional pre-read when forceOverwrite is true", async () => {
    const setMock = vi.fn();
    runTransactionMock.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) =>
      cb({
        get: async (ref: { path: string }) => ({
          exists: ref.path.startsWith("store_layout_drafts/"),
          data: () => ({ currentVersion: 2, draft: { draftRevision: 5, sections: [SAMPLE_SECTION] } }),
        }),
        set: setMock,
      })
    );

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], {
      forceOverwrite: true,
    });

    expect(saved.draftRevision).toBe(6);
    expect(getMock).not.toHaveBeenCalled();
    expect(runTransactionMock).toHaveBeenCalledTimes(1);
    expect(setMock.mock.calls[0]?.[0]?.path).toBe("store_layout_drafts/seller_1");
  });

  it("falls back seamlessly to legacy store_layouts/{sellerId}.draft when store_layout_drafts does not exist yet", async () => {
    const setMock = vi.fn();
    getMock.mockImplementation(async (name: string) => {
      if (name === "store_layout_drafts") return { exists: false, data: () => undefined };
      return {
        exists: true,
        data: () => ({
          currentVersion: 3,
          draft: { draftRevision: 10, sections: [SAMPLE_SECTION], status: "draft", updatedAt: "2026-12-26T08:00:00.000Z" },
          published: { versionNumber: 3, sections: [{ ...SAMPLE_SECTION, settings: { title: "B".repeat(200_000) } }] },
        }),
      };
    });

    const saved = await StoreLayoutService.saveDraftLayout("seller_1", [SAMPLE_SECTION], { expectedRevision: 10 });
    expect(saved.draftRevision).toBe(10);
    expect(runTransactionMock).not.toHaveBeenCalled();
    expect(setMock).not.toHaveBeenCalled();
  });
});

