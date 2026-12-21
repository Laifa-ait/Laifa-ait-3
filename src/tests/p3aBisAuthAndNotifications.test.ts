import { describe, it, expect, vi, beforeEach } from "vitest";
import express, { Express, Request, Response, NextFunction } from "express";
import request from "supertest";

const verifyIdTokenMock = vi.fn();
const mockDocGet = vi.fn();
const mockAdd = vi.fn();
const mockGenerateContent = vi.fn();

const mockCollectionData = new Map<string, Record<string, Record<string, unknown>>>();

vi.mock("../config/firebase-admin", () => ({
  admin: {
    auth: () => ({
      verifyIdToken: verifyIdTokenMock,
      verifySessionCookie: verifyIdTokenMock,
    }),
    firestore: {
      FieldValue: {
        serverTimestamp: () => "SERVER_TIMESTAMP",
      },
    },
  },
  db: {
    collection: (name: string) => ({
      doc: (id: string) => ({
        get: async () => {
          if (name === "users") {
            return mockDocGet(id);
          }
          const col = mockCollectionData.get(name);
          const data = col?.[id];
          return {
            exists: Boolean(data),
            data: () => data,
          };
        },
      }),
      add: (payload: Record<string, unknown>) => mockAdd(payload),
    }),
  },
}));

vi.mock("../config/gemini", () => ({
  ai: {
    models: {
      generateContent: (args: unknown) => mockGenerateContent(args),
    },
  },
  DEFAULT_GEMINI_MODEL: "gemini-2.5-flash",
}));

import {
  resolveAuthentication,
  require2FA,
  clearUserProfileCache,
  type AuthenticatedRequest,
} from "../middlewares/auth";
import notificationRouter from "../domains/notifications/notification.routes";

describe("P3-A-bis — verifyIdToken checkRevoked, fail-closed require2FA, and notifications IDOR", () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    clearUserProfileCache();
    mockCollectionData.clear();
    mockAdd.mockResolvedValue({ id: "notif_1" });
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        title: { fr: "Titre", ar: "عنوان", en: "Title" },
        message: { fr: "Msg", ar: "رسالة", en: "Msg" },
      }),
    });

    app = express();
    app.use(express.json());
    app.use((req: Request, _res: Response, next: NextFunction) => {
      const uid = req.header("x-test-uid");
      const role = req.header("x-test-role") || "buyer";
      if (uid) {
        (req as AuthenticatedRequest).user = { uid, role, status: "active" };
      }
      next();
    });
    app.use(notificationRouter);
  });

  it("calls admin.auth().verifyIdToken with checkRevoked=true for Bearer tokens", async () => {
    verifyIdTokenMock.mockResolvedValueOnce({
      uid: "buyer_1",
      role: "buyer",
      auth_time: Math.floor(Date.now() / 1000),
    });
    mockDocGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ role: "buyer", status: "active" }),
    });

    const req = {
      headers: { authorization: "Bearer some-jwt-token" },
    } as unknown as AuthenticatedRequest;

    const result = await resolveAuthentication(req);
    expect(result.status).toBe("authenticated");
    expect(verifyIdTokenMock).toHaveBeenCalledWith("some-jwt-token", true);
  });

  it("fails closed (403 MFA_REQUIRED) in require2FA when user document is absent", async () => {
    mockDocGet.mockResolvedValueOnce({ exists: false, data: () => undefined });
    const status = vi.fn().mockReturnThis();
    const json = vi.fn();
    const next = vi.fn();

    await require2FA(
      { user: { uid: "ghost_admin", auth_time: Math.floor(Date.now() / 1000) } } as AuthenticatedRequest,
      { status, json } as unknown as Response,
      next
    );

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ error: "MFA_REQUIRED" }));
    expect(next).not.toHaveBeenCalled();
  });

  it("fails closed (403 MFA_REQUIRED) in require2FA when 2FA is not enabled", async () => {
    mockDocGet.mockResolvedValueOnce({
      exists: true,
      data: () => ({ role: "admin", is2FAEnabled: false, verification: { verified: false } }),
    });
    const status = vi.fn().mockReturnThis();
    const json = vi.fn();
    const next = vi.fn();

    await require2FA(
      { user: { uid: "no_mfa_admin", auth_time: Math.floor(Date.now() / 1000) } } as AuthenticatedRequest,
      { status, json } as unknown as Response,
      next
    );

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ error: "MFA_REQUIRED" }));
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects IDOR notification send (403) when non-admin sends to another user without order/conversation", async () => {
    const res = await request(app)
      .post("/api/v1/notifications/send")
      .set("x-test-uid", "attacker_1")
      .set("x-test-role", "buyer")
      .send({
        recipientId: "victim_2",
        title: "Salut",
        message: "Test IDOR",
      });

    expect(res.status).toBe(403);
    expect(mockAdd).not.toHaveBeenCalled();
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it("rejects IDOR notification send (403) when caller is not a participant of the referenced order", async () => {
    mockCollectionData.set("orders", {
      order_123: { userId: "buyer_real", sellerId: "seller_real" },
    });

    const res = await request(app)
      .post("/api/v1/notifications/send")
      .set("x-test-uid", "attacker_1")
      .set("x-test-role", "buyer")
      .send({
        recipientId: "seller_real",
        orderId: "order_123",
        title: "Salut",
        message: "Tentative IDOR commande",
      });

    expect(res.status).toBe(403);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it("rejects non-admin sending type=system notification with 403", async () => {
    const res = await request(app)
      .post("/api/v1/notifications/send")
      .set("x-test-uid", "user_1")
      .set("x-test-role", "buyer")
      .send({
        recipientId: "user_1",
        type: "system",
        title: "Alerte",
        message: "Fake system alert",
      });

    expect(res.status).toBe(403);
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it("allows notification send (201) when both sender and recipient participate in the referenced order", async () => {
    mockCollectionData.set("orders", {
      order_123: { userId: "buyer_1", sellerId: "seller_1" },
    });

    const res = await request(app)
      .post("/api/v1/notifications/send")
      .set("x-test-uid", "buyer_1")
      .set("x-test-role", "buyer")
      .send({
        recipientId: "seller_1",
        orderId: "order_123",
        title: "Question",
        message: "Où est ma commande ?",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(mockAdd).toHaveBeenCalledTimes(1);
  });

  it("allows admin to send system notification to any recipient (201)", async () => {
    const res = await request(app)
      .post("/api/v1/notifications/send")
      .set("x-test-uid", "admin_1")
      .set("x-test-role", "admin")
      .send({
        recipientId: "user_99",
        type: "system",
        title: "Information",
        message: "Mise à jour du compte",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(mockAdd).toHaveBeenCalledTimes(1);
  });
});
