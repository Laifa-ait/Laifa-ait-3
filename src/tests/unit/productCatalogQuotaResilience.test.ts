import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, docGetMock, transactionMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  docGetMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("../../config/firebase-admin", () => {
  const queryStub = {
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    get: getMock,
  };
  return {
    admin: {
      apps: [{}],
      firestore: {
        FieldPath: { documentId: () => "__name__" },
      },
    },
    db: {
      collection: vi.fn(() => ({
        ...queryStub,
        doc: vi.fn(() => ({ get: docGetMock })),
      })),
      runTransaction: transactionMock,
    },
  };
});

import {
  clearProductCatalogCache,
  productCatalogRouter,
} from "../../domains/product/controllers/productCatalog.controller";
import {
  isFirestoreAdminCircuitOpen,
  resetFirestoreAdminCircuit,
} from "../../utils/firestoreTimeout";
import { executeProductPublisherJob } from "../../workers/productPublisher";

const QUOTA_ERROR = new Error(
  "8 RESOURCE_EXHAUSTED: Quota limit exceeded. Quota exceeded for quota metric 'Free daily read units per project (free tier database)'"
);

describe("Product Catalog & Worker Firestore Quota Resilience", () => {
  const app = express();
  app.use(express.json());
  app.use(productCatalogRouter);

  beforeEach(() => {
    vi.clearAllMocks();
    clearProductCatalogCache();
    resetFirestoreAdminCircuit();
  });

  it("GET /api/v1/products?ids=... degrades gracefully on RESOURCE_EXHAUSTED and trips the circuit breaker", async () => {
    getMock.mockRejectedValueOnce(QUOTA_ERROR);

    const firstRes = await request(app).get("/api/v1/products?ids=prodA,prodB,prodC");
    expect(firstRes.status).toBe(200);
    expect(firstRes.body).toEqual({ products: [], degraded: true });
    expect(isFirestoreAdminCircuitOpen()).toBe(true);
    expect(getMock).toHaveBeenCalledTimes(1);

    // Subsequent call while circuit is open must NOT touch Firestore at all
    const secondRes = await request(app).get("/api/v1/products?ids=prodA,prodB,prodC");
    expect(secondRes.status).toBe(200);
    expect(secondRes.body).toEqual({ products: [], degraded: true });
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it("GET /api/v1/products?featured=true does not run a fallback Firestore query after RESOURCE_EXHAUSTED", async () => {
    getMock.mockRejectedValueOnce(QUOTA_ERROR);

    const res = await request(app).get("/api/v1/products?featured=true&limit=8");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ products: [], degraded: true });
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it("GET /api/v1/products/:id returns 503 FIRESTORE_QUOTA_EXCEEDED instead of 500 on quota exhaustion", async () => {
    docGetMock.mockRejectedValueOnce(QUOTA_ERROR);

    const res = await request(app).get("/api/v1/products/prod-missing-1");
    expect(res.status).toBe(503);
    expect(res.body.code).toBe("FIRESTORE_QUOTA_EXCEEDED");
    expect(isFirestoreAdminCircuitOpen()).toBe(true);

    // Second call short-circuits without hitting Firestore again
    const res2 = await request(app).get("/api/v1/products/prod-missing-2");
    expect(res2.status).toBe(503);
    expect(docGetMock).toHaveBeenCalledTimes(1);
  });

  it("productPublisher skips Firestore transactions while the quota circuit breaker is open", async () => {
    getMock.mockRejectedValueOnce(QUOTA_ERROR);
    await request(app).get("/api/v1/products?ids=prodA");
    expect(isFirestoreAdminCircuitOpen()).toBe(true);

    const updated = await executeProductPublisherJob();
    expect(updated).toBe(0);
    expect(transactionMock).not.toHaveBeenCalled();
  });
});
