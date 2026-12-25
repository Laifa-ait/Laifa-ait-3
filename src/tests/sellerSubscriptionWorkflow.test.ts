import { describe, it, expect, vi, beforeEach } from "vitest";
import express, { Request, Response, NextFunction } from "express";
import request from "supertest";

let currentMockUser: { uid: string; role: string; email?: string } | null = null;

vi.mock("../middlewares/auth", () => ({
  authenticateToken: (req: Request, res: Response, next: NextFunction) => {
    if (!currentMockUser) return res.status(401).json({ error: "Authentification requise" });
    (req as unknown as { user: unknown }).user = currentMockUser;
    next();
  },
  authorizeSeller: (_req: Request, res: Response, next: NextFunction) => {
    if (!currentMockUser || (currentMockUser.role !== "seller" && currentMockUser.role !== "admin")) {
      return res.status(403).json({ error: "Accès réservé aux vendeurs" });
    }
    next();
  },
  authorizeAdmin: (_req: Request, res: Response, next: NextFunction) => {
    if (!currentMockUser || currentMockUser.role !== "admin") return res.status(403).json({ error: "Accès administrateur requis" });
    next();
  },
  require2FA: (_req: Request, _res: Response, next: NextFunction) => next()
}));

interface MockSubscriptionRecord { status?: string; [key: string]: unknown; }
const mockStore: Record<string, Record<string, MockSubscriptionRecord>> = {
  subscription_plans: {}, subscription_requests: {}, seller_subscriptions: {}, audit_logs: {}, user_notifications: {}
};

vi.mock("../config/firebase-admin", () => {
  const getCollection = (colName: string) => ({
    doc: (docId?: string) => {
      const id = docId || `mock_id_${Math.random().toString(36).substring(2, 9)}`;
      return {
        id,
        get: vi.fn(async () => {
          const data = mockStore[colName]?.[id];
          return { exists: Boolean(data), data: () => data, id };
        }),
        set: vi.fn(async (data: Record<string, unknown>, opts?: { merge?: boolean }) => {
          if (!mockStore[colName]) mockStore[colName] = {};
          if (opts?.merge && mockStore[colName][id]) {
            mockStore[colName][id] = { ...(mockStore[colName][id] as object), ...data };
          } else {
            mockStore[colName][id] = data;
          }
          return { id };
        }),
        update: vi.fn(async (data: Record<string, unknown>) => {
          if (!mockStore[colName]?.[id]) throw new Error("Document introuvable");
          mockStore[colName][id] = { ...(mockStore[colName][id] as object), ...data };
        })
      };
    },
    get: vi.fn(async () => {
      const docs = Object.entries(mockStore[colName] || {}).map(([id, d]) => ({ id, data: () => d }));
      return { empty: docs.length === 0, docs };
    }),
    limit: vi.fn((n: number) => ({
      get: vi.fn(async () => {
        const docs = Object.entries(mockStore[colName] || {}).slice(0, n).map(([id, d]) => ({ id, data: () => d }));
        return { empty: docs.length === 0, docs };
      })
    })),
    where: vi.fn(function (field: string, op: string, value: unknown) {
      const filters: Array<{ field: string; op: string; value: unknown }> = [{ field, op, value }];
      const evalDocs = () => {
        const docs = Object.entries(mockStore[colName] || {})
          .filter(([, d]) => filters.every((f) => {
            const actual = d[f.field];
            if (f.op === "==") return actual === f.value;
            if (f.op === "in" && Array.isArray(f.value)) return f.value.includes(actual);
            return true;
          }))
          .map(([id, d]) => ({ id, data: () => d }));
        return { empty: docs.length === 0, docs };
      };
      const queryObj = {
        where: vi.fn((nextField: string, nextOp: string, nextValue: unknown) => {
          filters.push({ field: nextField, op: nextOp, value: nextValue });
          return queryObj;
        }),
        orderBy: vi.fn(() => queryObj),
        limit: vi.fn((n: number) => ({
          get: vi.fn(async () => {
            const res = evalDocs();
            const sliced = res.docs.slice(0, n);
            return { empty: sliced.length === 0, docs: sliced };
          }),
        })),
        get: vi.fn(async () => evalDocs()),
      };
      return queryObj;
    }),
    orderBy: vi.fn(() => ({
      limit: vi.fn(async () => ({
        empty: Object.keys(mockStore[colName] || {}).length === 0,
        docs: Object.entries(mockStore[colName] || {}).map(([id, d]) => ({ id, data: () => d }))
      }))
    })),
    add: vi.fn(async (data: Record<string, unknown>) => {
      const id = `mock_add_${Math.random().toString(36).substring(2, 9)}`;
      if (!mockStore[colName]) mockStore[colName] = {};
      mockStore[colName][id] = data;
      return { id };
    })
  });

  const mockDb = {
    collection: vi.fn(getCollection),
    batch: vi.fn(() => ({
      set: vi.fn(),
      commit: vi.fn()
    })),
    runTransaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        get: vi.fn(async (ref: { id: string }) => {
          const docId = ref.id;
          for (const col of Object.keys(mockStore)) {
            if (mockStore[col][docId]) return { exists: true, data: () => mockStore[col][docId], id: docId };
          }
          return { exists: false, data: () => undefined, id: docId };
        }),
        set: vi.fn((ref: { id: string }, data: Record<string, unknown>) => {
          const col = ref.id.startsWith("sub_") ? "seller_subscriptions" : "audit_logs";
          if (!mockStore[col]) mockStore[col] = {};
          mockStore[col][ref.id] = data;
        }),
        update: vi.fn((ref: { id: string }, data: Record<string, unknown>) => {
          for (const col of Object.keys(mockStore)) {
            if (mockStore[col][ref.id]) mockStore[col][ref.id] = { ...(mockStore[col][ref.id] as object), ...data };
          }
        })
      };
      return await callback(tx);
    })
  };

  return { db: mockDb, admin: { firestore: () => mockDb } };
});

import sellerSubscriptionRouter from "../domains/seller/controllers/SellerSubscriptionController";
import adminSubscriptionRouter from "../domains/admin/routes/adminSubscription.routes";

const app = express();
app.use(express.json());
app.use(sellerSubscriptionRouter);
app.use("/api/v1", adminSubscriptionRouter);

describe("Olmart Commerce Studio - Paid Subscription Workflow", () => {
  beforeEach(() => {
    currentMockUser = null;
    for (const key of Object.keys(mockStore)) {
      mockStore[key] = {};
    }
    mockStore.users = {
      seller_dz_101: { shopName: "Atelier El Bahdja" },
    };
    mockStore.subscription_plans["plan_decouverte"] = {
      id: "plan_decouverte",
      name: "Boutique Gratuite",
      price: 0,
      currency: "DZD",
      durationDays: 365,
      features: ["standard_store"],
      limits: { maxPages: 1 },
      isActive: true
    };
    mockStore.subscription_plans["plan_studio_mensuel"] = {
      id: "plan_studio_mensuel",
      name: "Studio Mensuel",
      price: 2900,
      currency: "DZD",
      durationDays: 30,
      features: ["studio_publish", "custom_pages"],
      limits: { maxPages: 10, maxCustomSections: 30, tiktokAdsAllowed: true, analyticsAdvanced: true },
      isActive: true
    };
    mockStore.subscription_plans["plan_studio_annuel"] = {
      id: "plan_studio_annuel",
      name: "Studio Annuel",
      price: 24900,
      currency: "DZD",
      durationDays: 365,
      features: ["studio_publish", "custom_pages", "custom_domain"],
      limits: { maxPages: 25, maxCustomSections: 60, customDomainAllowed: true, tiktokAdsAllowed: true, analyticsAdvanced: true },
      isActive: true
    };
  });

  it("lists only active paid monthly and annual Studio plans", async () => {
    currentMockUser = { uid: "seller_dz_101", role: "seller", email: "vendeur@olmart.dz" };
    const res = await request(app).get("/api/v1/seller/subscription/plans");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const planIds = (res.body.data as Array<{ id: string }>).map((p) => p.id);
    expect(planIds).toEqual(["plan_studio_mensuel", "plan_studio_annuel"]);
  });

  it("creates a paid monthly subscription request, rejects duplicates, and allows payment declaration with HTTPS proof", async () => {
    currentMockUser = { uid: "seller_dz_101", role: "seller", email: "vendeur@olmart.dz" };

    const created = await request(app).post("/api/v1/seller/subscription/request").send({ planId: "plan_studio_mensuel" });
    expect(created.status).toBe(200);
    expect(created.body.success).toBe(true);
    expect(created.body.data.status).toBe("pending");
    const requestId = created.body.data.id as string;

    const duplicate = await request(app).post("/api/v1/seller/subscription/request").send({ planId: "plan_studio_annuel" });
    expect(duplicate.status).toBe(400);

    const invalidProof = await request(app).post("/api/v1/seller/subscription/declare-payment").send({
      requestId,
      transactionReference: "BARIDI-001",
      paymentDate: "2026-10-24",
      proofFileUrl: "http://insecure.example.com/recu.png",
    });
    expect(invalidProof.status).toBe(400);
    expect(String(invalidProof.body.error)).toContain("HTTPS");

    const declared = await request(app).post("/api/v1/seller/subscription/declare-payment").send({
      requestId,
      transactionReference: "BARIDI-001",
      paymentDate: "2026-10-24",
      proofFileUrl: "https://storage.olmart.dz/proofs/recu.png",
    });
    expect(declared.status).toBe(200);
    expect(declared.body.data.status).toBe("payment_declared");
  });

  it("IDOR protection: Seller cannot declare payment on another seller's request", async () => {
    mockStore.subscription_requests["req_456"] = {
      id: "req_456",
      sellerId: "seller_victim",
      status: "payment_requested"
    };

    currentMockUser = { uid: "seller_attacker", role: "seller" };
    const res = await request(app)
      .post("/api/v1/seller/subscription/declare-payment")
      .send({
        requestId: "req_456",
        transactionReference: "FRAUD-REF-123",
        paymentDate: "2026-10-13"
      });

    expect([400, 404]).toContain(res.status);
    expect(String(res.body.error)).toContain("Accès refusé");
    expect(mockStore.subscription_requests["req_456"].status).toBe("payment_requested");
  });
});
