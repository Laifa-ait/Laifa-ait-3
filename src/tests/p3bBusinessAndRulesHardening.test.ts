import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";

const { mockUserDocGet, mockCouponDocGet, mockCouponDocUpdate } = vi.hoisted(() => ({
  mockUserDocGet: vi.fn(),
  mockCouponDocGet: vi.fn(),
  mockCouponDocUpdate: vi.fn(),
}));

vi.mock("../config/firebase-admin", () => ({
  db: {
    collection: (name: string) => ({
      doc: (id: string) => {
        if (name === "users") {
          return { id, get: mockUserDocGet };
        }
        if (name === "coupons") {
          return { id, get: mockCouponDocGet, update: mockCouponDocUpdate };
        }
        return {
          id,
          get: async () => ({ exists: false, data: () => undefined }),
          update: async () => undefined,
        };
      },
    }),
  },
  admin: {
    firestore: {
      FieldValue: {
        increment: (n: number) => ({ __increment: n }),
        serverTimestamp: () => "SERVER_TIMESTAMP",
      },
    },
    auth: () => ({
      verifyIdToken: vi.fn(),
    }),
  },
}));

vi.mock("../middlewares/auth", async () => {
  const actual = await vi.importActual<typeof import("../middlewares/auth")>("../middlewares/auth");
  return {
    ...actual,
    authenticateToken: (req: express.Request & { user?: Record<string, unknown> }, _res: express.Response, next: express.NextFunction) => {
      req.user = { uid: "admin_1", role: "admin", status: "active", auth_time: Math.floor(Date.now() / 1000) };
      next();
    },
    authorizeAdmin: (_req: express.Request, _res: express.Response, next: express.NextFunction) => next(),
    require2FA: actual.require2FA,
  };
});

import { require2FA, AuthenticatedRequest } from "../middlewares/auth";
import { clearUserProfileCache } from "../middlewares/authProfileCache";
import adminMarketingRouter from "../domains/admin/routes/adminMarketing.routes";
import { DEFAULT_GLOBAL_SETTINGS } from "../types/adminSettings";

const ROOT = process.cwd();
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

describe("P3-B Business Model Integrity, Auth NaN Guard & Coupon 404", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearUserProfileCache("nan_uid");
    clearUserProfileCache("admin_1");
  });

  it("rejects require2FA with 403 MFA_REQUIRED when verifiedAt parses to NaN", async () => {
    const authTimeSec = Math.floor(Date.now() / 1000);
    mockUserDocGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        is2FAEnabled: true,
        verification: {
          verified: true,
          verifiedAt: "not-a-valid-date",
        },
      }),
    });

    const req = { user: { uid: "nan_uid", auth_time: authTimeSec } } as unknown as AuthenticatedRequest;
    const status = vi.fn().mockReturnThis();
    const json = vi.fn();
    const res = { status, json } as unknown as express.Response;
    const next = vi.fn();

    await require2FA(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: "MFA_REQUIRED",
      })
    );
  });

  it("returns 404 when clicking a non-existent coupon in adminMarketing.routes.ts", async () => {
    mockUserDocGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        is2FAEnabled: true,
        verification: {
          verified: true,
          verifiedAt: { toMillis: () => Date.now() + 60_000 },
        },
      }),
    });
    mockCouponDocGet.mockResolvedValueOnce({ exists: false });

    const app = express();
    app.use(express.json());
    app.use(adminMarketingRouter);

    const res = await request(app).post("/admin/promotions/coupons/missing-id/click");

    expect(res.status).toBe(404);
    expect(mockCouponDocUpdate).not.toHaveBeenCalled();
  });

  it("keeps DEFAULT_GLOBAL_SETTINGS aligned with 0% commission and no escrow by default", () => {
    expect(DEFAULT_GLOBAL_SETTINGS.defaultCommissionRatePercent).toBe(0);
    expect(DEFAULT_GLOBAL_SETTINGS.escrowProtectionEnabled).toBe(false);
  });

  it("verifies P3-B static hardening across rules, Gemini model, SellerRoutes, CartConfigTab, and OlmaVectorMap", () => {
    const rules = read("firestore.rules");
    expect(rules).toMatch(/match \/homepage_versions\/\{id\}\s*\{\s*allow read: if isAdmin\(\);/);
    expect(rules).toContain("resource.data.status in ['approved', 'replied', 'active']");
    expect(rules).toContain("resource.data.isHidden != true");

    expect(read("src/domains/dispute/controllers/DisputeController.ts")).not.toContain("gemini-2.0-flash");
    expect(read("src/domains/dispute/controllers/DisputeController.ts")).toContain("model: DEFAULT_GEMINI_MODEL");
    expect(read("src/domains/order/controllers/OrderDisputeController.ts")).not.toContain("gemini-2.0-flash");
    expect(read("src/domains/order/controllers/OrderDisputeController.ts")).toContain("model: DEFAULT_GEMINI_MODEL");

    expect(read("src/routes/SellerRoutes.tsx")).toContain("allowedRoles={[ROLES.SELLER, ROLES.ADMIN, ROLES.SUPERADMIN]}");
    expect(read("src/components/Admin/AgentModalTabs/CartConfigTab.tsx")).not.toContain("amine.belk@gmail.com");
    expect(read("src/components/Admin/AgentModalTabs/CartConfigTab.tsx")).toContain("client@example.com");
    expect(read("src/components/OlmaImmo/OlmaVectorMap.tsx")).not.toContain("sm:left-auto sm:right-auto sm:left-1/2");
    expect(read("src/domains/order/services/orderStatus.service.ts")).not.toContain('"escrow_held"');
    expect(read("src/domains/order/services/orderStatus.service.ts")).toContain('"pending_confirmation"');
  });
});
