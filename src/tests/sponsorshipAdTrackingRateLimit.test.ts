import { describe, it, expect, vi, beforeEach } from "vitest";
import express, { Request, Response, NextFunction } from "express";
import request from "supertest";

const { mockRecordAnalyticsEvent, mockRecordArtisanEvent } = vi.hoisted(() => ({
  mockRecordAnalyticsEvent: vi.fn().mockResolvedValue({
    success: true,
    recorded: true,
    deduplicated: false,
  }),
  mockRecordArtisanEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../domains/sponsorship/sponsoredCampaign.service", () => ({
  SponsoredCampaignService: {
    getPublicSponsoredProducts: vi.fn().mockResolvedValue([]),
    recordAnalyticsEvent: mockRecordAnalyticsEvent,
  },
}));

vi.mock("../domains/artisan/services/artisanAds.service", () => ({
  ArtisanAdsService: {
    getSponsoredFeed: vi.fn().mockResolvedValue([]),
    recordEvent: mockRecordArtisanEvent,
    listMyCampaigns: vi.fn().mockResolvedValue([]),
    createArtisanBoostCampaign: vi.fn(),
    toggleOwnCampaign: vi.fn(),
  },
  computeArtisanQualityBreakdown: vi.fn(),
}));

vi.mock("../domains/artisan/services/artisanAdsAdmin.service", () => ({
  ArtisanAdsAdminService: {
    listAll: vi.fn().mockResolvedValue({ campaigns: [], sponsors: [] }),
    createSponsorAd: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

vi.mock("../domains/artisan/artisan.service", () => ({
  ArtisanServiceLayer: {
    getArtisanByUserId: vi.fn().mockResolvedValue(null),
  },
}));

vi.mock("../middlewares/auth", () => ({
  authenticateToken: (_req: Request, _res: Response, next: NextFunction) => next(),
  authorizeAdmin: (_req: Request, _res: Response, next: NextFunction) => next(),
}));

import publicSponsoredRouter, {
  deriveClientFingerprint,
} from "../domains/sponsorship/controllers/publicSponsoredCampaign.controller";
import { artisanAdsRouter } from "../domains/artisan/artisan.ads.routes";

describe("ADS-01 — Public ad tracking rate limit & fingerprint hardening", () => {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.use("/api/v1/public/sponsored", publicSponsoredRouter);
  app.use("/api/v1", artisanAdsRouter);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("derives the same SHA-256 fingerprint for the same IP/UA regardless of sessionId in req.body", async () => {
    const ip = "198.51.100.42";
    const ua = "OlmartTestBrowser/1.0";

    const res1 = await request(app)
      .post("/api/v1/public/sponsored/events")
      .set("X-Forwarded-For", ip)
      .set("User-Agent", ua)
      .send({
        campaignId: "camp_fp_1",
        eventType: "click",
        placement: "home",
        productId: "prod_1",
        sessionId: "random_session_alpha_1111",
      });

    const res2 = await request(app)
      .post("/api/v1/public/sponsored/events")
      .set("X-Forwarded-For", ip)
      .set("User-Agent", ua)
      .send({
        campaignId: "camp_fp_1",
        eventType: "click",
        placement: "home",
        productId: "prod_1",
        sessionId: "random_session_beta_2222",
      });

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(mockRecordAnalyticsEvent).toHaveBeenCalledTimes(2);

    const call1 = mockRecordAnalyticsEvent.mock.calls[0][0] as { clientIdentifier: string };
    const call2 = mockRecordAnalyticsEvent.mock.calls[1][0] as { clientIdentifier: string };
    expect(call1.clientIdentifier).toBe(call2.clientIdentifier);
    expect(call1.clientIdentifier).toMatch(/^[a-f0-9]{24}$/);

    const reqSame = {
      ip,
      socket: { remoteAddress: ip },
      headers: { "user-agent": ua },
    } as unknown as Request;
    const reqOtherUa = {
      ip,
      socket: { remoteAddress: ip },
      headers: { "user-agent": "DifferentAgent/2.0" },
    } as unknown as Request;

    expect(deriveClientFingerprint(reqSame)).toBe(call1.clientIdentifier);
    expect(deriveClientFingerprint(reqOtherUa)).not.toBe(call1.clientIdentifier);
  });

  const rateLimitCases: Array<{
    name: string;
    ip: string;
    path: string;
    body: Record<string, unknown>;
  }> = [
    {
      name: "POST /api/v1/public/sponsored/events",
      ip: "203.0.113.10",
      path: "/api/v1/public/sponsored/events",
      body: {
        campaignId: "camp_rl_1",
        eventType: "impression",
        placement: "home",
        productId: "prod_1",
      },
    },
    {
      name: "POST /api/v1/public/sponsored/sponsorships/:campaignId/impression",
      ip: "203.0.113.11",
      path: "/api/v1/public/sponsored/sponsorships/camp_rl_2/impression",
      body: { placement: "home", productId: "prod_2" },
    },
    {
      name: "POST /api/v1/public/sponsored/sponsorships/:campaignId/click",
      ip: "203.0.113.12",
      path: "/api/v1/public/sponsored/sponsorships/camp_rl_3/click",
      body: { placement: "home", productId: "prod_3" },
    },
    {
      name: "POST /api/v1/artisans/ads/events",
      ip: "203.0.113.13",
      path: "/api/v1/artisans/ads/events",
      body: { campaignId: "artisan_camp_1", eventType: "click" },
    },
  ];

  for (const tc of rateLimitCases) {
    it(`returns 429 after 30 requests/min on ${tc.name}`, async () => {
      for (let i = 0; i < 30; i++) {
        const res = await request(app)
          .post(tc.path)
          .set("X-Forwarded-For", tc.ip)
          .send(tc.body);
        expect(res.status).toBe(200);
      }

      const throttled = await request(app)
        .post(tc.path)
        .set("X-Forwarded-For", tc.ip)
        .send(tc.body);
      expect(throttled.status).toBe(429);
      expect(throttled.body.success).toBe(false);
    });
  }
});
