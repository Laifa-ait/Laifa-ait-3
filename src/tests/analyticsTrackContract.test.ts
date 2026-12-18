import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { AnalyticsEventSchema, analyticsRouter } from "../domains/marketing/analytics.routes";
import { buildPerformanceAnalyticsEvent } from "../utils/performance";
import { toServerAnalyticsPayload, type AnalyticsEvent } from "../utils/analyticsEngine";

describe("Analytics Track Contract (POST /api/v1/analytics/track)", () => {
  const createTestApp = () => {
    const app = express();
    app.use(express.json());
    app.use(analyticsRouter);
    return app;
  };

  it("produces a valid strict payload from buildPerformanceAnalyticsEvent", async () => {
    const event = buildPerformanceAnalyticsEvent(
      {
        domainLookupStart: 10,
        domainLookupEnd: 24.7,
        connectStart: 25,
        connectEnd: 58.2,
        startTime: 0,
        responseStart: 142.4,
        domContentLoadedEventEnd: 512.9,
        loadEventEnd: Number.NaN,
      },
      "/shop",
      1766000000000
    );

    const parsed = AnalyticsEventSchema.safeParse(event);
    expect(parsed.success).toBe(true);
    expect(event).toEqual({
      type: "performance",
      name: "page_load_performance",
      path: "/shop",
      clientTimestamp: 1766000000000,
      metadata: {
        dns: 15,
        tcp: 33,
        ttfb: 142,
        domLoad: 513,
        fullLoad: 0,
      },
    });

    const res = await request(createTestApp())
      .post("/api/v1/analytics/track")
      .send({ events: [event] });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, success: true, count: 1 });
  });

  it("strips PII (userEmail, id) and non-primitive metadata in toServerAnalyticsPayload", async () => {
    const rawEvent: AnalyticsEvent = {
      id: "evt_internal_123",
      name: "product_view",
      timestamp: 1766000001234,
      userEmail: "buyer@example.com",
      metadata: {
        productId: "prod_42",
        category: "Mode",
        price: 4500,
        inStock: true,
        discount: null,
        invalidNaN: Number.NaN,
        nestedObject: { shouldBeDropped: true },
        nestedArray: ["drop"],
        longText: "x".repeat(400),
      },
    };

    const payload = toServerAnalyticsPayload(rawEvent, "/product/prod_42");
    expect("id" in payload).toBe(false);
    expect("userEmail" in payload).toBe(false);
    expect("timestamp" in payload).toBe(false);

    expect(payload.productId).toBe("prod_42");
    expect(payload.category).toBe("Mode");
    expect(payload.path).toBe("/product/prod_42");
    expect(payload.clientTimestamp).toBe(1766000001234);
    expect(payload.metadata).toEqual({
      productId: "prod_42",
      category: "Mode",
      price: 4500,
      inStock: true,
      discount: null,
      longText: "x".repeat(256),
    });

    const parsed = AnalyticsEventSchema.safeParse(payload);
    expect(parsed.success).toBe(true);

    const res = await request(createTestApp())
      .post("/api/v1/analytics/track")
      .send({ events: [payload] });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, success: true, count: 1 });
  });

  it("still rejects unaligned legacy payloads with HTTP 400 (strict schema preserved)", async () => {
    const res = await request(createTestApp())
      .post("/api/v1/analytics/track")
      .send({
        events: [
          {
            id: "evt_legacy",
            name: "product_view",
            timestamp: Date.now(),
            userEmail: "leak@example.com",
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
