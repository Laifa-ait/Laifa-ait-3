import { describe, it, expect, vi, beforeEach } from "vitest";
import express, { Request, Response, NextFunction } from "express";
import request from "supertest";

interface FakeDoc {
  id: string;
  data: () => { email?: string; active?: boolean; segment?: string };
}

let allSubscribers: FakeDoc[] = [];
const recordedMails: Array<{ to: string; message: { subject: string; html: string } }> = [];
const recordedCampaigns: Array<Record<string, unknown>> = [];
const recordedAudits: Array<Record<string, unknown>> = [];
const observedLimits: number[] = [];
const observedStartAfterIds: string[] = [];

function buildSubscriberQuery(state: {
  limit?: number;
  startAfterId?: string;
  segment?: string;
}) {
  return {
    where: vi.fn((field: string, _op: string, value: unknown) => {
      if (field === "segment" && typeof value === "string") {
        return buildSubscriberQuery({ ...state, segment: value });
      }
      return buildSubscriberQuery(state);
    }),
    orderBy: vi.fn(() => buildSubscriberQuery(state)),
    limit: vi.fn((n: number) => {
      observedLimits.push(n);
      return buildSubscriberQuery({ ...state, limit: n });
    }),
    startAfter: vi.fn((doc: FakeDoc) => {
      observedStartAfterIds.push(doc.id);
      return buildSubscriberQuery({ ...state, startAfterId: doc.id });
    }),
    get: vi.fn(async () => {
      let filtered = allSubscribers.filter((d) => {
        if (state.segment && d.data().segment !== state.segment) return false;
        return true;
      });
      if (state.startAfterId) {
        const idx = filtered.findIndex((d) => d.id === state.startAfterId);
        filtered = idx >= 0 ? filtered.slice(idx + 1) : [];
      }
      const page = state.limit ? filtered.slice(0, state.limit) : filtered;
      return {
        empty: page.length === 0,
        docs: page,
      };
    }),
  };
}

vi.mock("../middlewares/auth", () => ({
  authenticateToken: (req: Request & { user?: { uid: string; role: string } }, _res: Response, next: NextFunction) => {
    req.user = { uid: "admin_1", role: "admin" };
    next();
  },
  authorizeAdmin: (_req: Request, _res: Response, next: NextFunction) => next(),
  require2FA: (_req: Request, _res: Response, next: NextFunction) => next(),
}));

vi.mock("../config/firebase-admin", () => ({
  admin: {
    firestore: {
      FieldPath: {
        documentId: () => "__name__",
      },
      FieldValue: {
        serverTimestamp: () => "MOCK_TS",
      },
    },
  },
  db: {
    collection: vi.fn((name: string) => {
      if (name === "newsletter_subscribers") {
        return buildSubscriberQuery({});
      }
      if (name === "mail") {
        return {
          add: vi.fn(async (payload: { to: string; message: { subject: string; html: string } }) => {
            recordedMails.push(payload);
            return { id: `mail_${recordedMails.length}` };
          }),
        };
      }
      if (name === "newsletter_campaigns") {
        return {
          add: vi.fn(async (payload: Record<string, unknown>) => {
            recordedCampaigns.push(payload);
            return { id: "camp_1" };
          }),
        };
      }
      if (name === "audit_logs") {
        return {
          add: vi.fn(async (payload: Record<string, unknown>) => {
            recordedAudits.push(payload);
            return { id: "audit_1" };
          }),
        };
      }
      return { add: vi.fn(), get: vi.fn().mockResolvedValue({ empty: true, docs: [] }) };
    }),
  },
}));

vi.mock("../domains/admin/routes/adminBanner.routes", () => {
  const dummy = express.Router();
  return { default: dummy };
});

import adminMarketingRouter from "../domains/admin/routes/adminMarketing.routes";

describe("OPS-01 — Cursor-paginated newsletter_subscribers send", () => {
  const app = express();
  app.use(express.json());
  app.use("/api/v1", adminMarketingRouter);

  beforeEach(() => {
    allSubscribers = [];
    recordedMails.length = 0;
    recordedCampaigns.length = 0;
    recordedAudits.length = 0;
    observedLimits.length = 0;
    observedStartAfterIds.length = 0;
  });

  it("returns 400 when no active subscriber matches", async () => {
    const res = await request(app)
      .post("/api/v1/admin/send-newsletter")
      .send({ subject: "Promo", content: "<p>Bonjour</p>", targetAudience: "all" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Aucun abonné actif trouvé pour ce segment");
    expect(observedLimits).toEqual([500]);
  });

  it("paginates across multiple 500-doc cursor pages and records exact totalSent", async () => {
    // 520 subscribers: 500 on page 1 (2 without email), 20 on page 2 => 518 emails sent
    allSubscribers = Array.from({ length: 520 }, (_, i) => {
      const id = `sub_${String(i).padStart(4, "0")}`;
      const email = i === 10 || i === 11 ? undefined : `user${i}@example.com`;
      return {
        id,
        data: () => ({ email, active: true, segment: "vip" }),
      };
    });

    const res = await request(app)
      .post("/api/v1/admin/send-newsletter")
      .send({ subject: "Offre VIP", content: "<p>Exclusif</p>", targetAudience: "vip" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, count: 518 });
    expect(observedLimits).toEqual([500, 500]);
    expect(observedStartAfterIds).toEqual(["sub_0499"]);
    expect(recordedMails).toHaveLength(518);
    expect(recordedCampaigns[0]?.recipientCount).toBe(518);
    expect(recordedAudits[0]?.details).toEqual({ subject: "Offre VIP", recipientCount: 518 });
  });
});
