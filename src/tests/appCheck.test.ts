import { describe, it, expect, vi } from "vitest";
import express from "express";
import request from "supertest";
import { createAppCheckMiddleware } from "../middlewares/appCheck";

function buildTestApp(options: Parameters<typeof createAppCheckMiddleware>[0]) {
  const app = express();
  app.use(createAppCheckMiddleware(options));
  app.get("/healthz", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/v1/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/api/v1/protected", (req, res) => {
    const appCheck = (req as express.Request & { appCheck?: { appId: string } }).appCheck;
    res.json({ success: true, appId: appCheck?.appId || null });
  });
  return app;
}

describe("M-26 Firebase App Check Middleware (Monitoring & Fail-Closed Enforcement)", () => {
  it("passes through when both monitor and enforce are disabled", async () => {
    const verifyToken = vi.fn();
    const app = buildTestApp({ enforce: false, monitor: false, verifyToken });

    const res = await request(app).get("/api/v1/protected");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(verifyToken).not.toHaveBeenCalled();
  });

  it("allows traffic in monitor mode even when token is missing or invalid (2-week observation phase)", async () => {
    const verifyToken = vi.fn().mockRejectedValue(new Error("Invalid App Check token"));
    const app = buildTestApp({ enforce: false, monitor: true, verifyToken });

    const missingRes = await request(app).get("/api/v1/protected");
    expect(missingRes.status).toBe(200);

    const invalidRes = await request(app)
      .get("/api/v1/protected")
      .set("X-Firebase-AppCheck", "forged-token");
    expect(invalidRes.status).toBe(200);
    expect(verifyToken).toHaveBeenCalledWith("forged-token");
  });

  it("fails closed with HTTP 401 in enforce mode when X-Firebase-AppCheck is missing or invalid", async () => {
    const verifyToken = vi.fn().mockRejectedValue(new Error("Token expired"));
    const app = buildTestApp({ enforce: true, monitor: false, verifyToken });

    const missingRes = await request(app).get("/api/v1/protected");
    expect(missingRes.status).toBe(401);
    expect(missingRes.body.success).toBe(false);

    const invalidRes = await request(app)
      .get("/api/v1/protected")
      .set("X-Firebase-AppCheck", "bad-token");
    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.success).toBe(false);
    expect(JSON.stringify(invalidRes.body)).not.toContain("Token expired");
  });

  it("accepts verified X-Firebase-AppCheck tokens in enforce mode and attaches appId", async () => {
    const verifyToken = vi.fn().mockResolvedValue({
      appId: "1:844874786442:web:c065b25b51691394633172",
      token: { sub: "1:844874786442:web:c065b25b51691394633172" },
    });
    const app = buildTestApp({ enforce: true, monitor: false, verifyToken });

    const res = await request(app)
      .get("/api/v1/protected")
      .set("X-Firebase-AppCheck", "valid-appcheck-jwt");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.appId).toBe("1:844874786442:web:c065b25b51691394633172");
  });

  it("always bypasses /healthz and /api/v1/health probes even when enforce=true", async () => {
    const verifyToken = vi.fn();
    const app = buildTestApp({ enforce: true, monitor: false, verifyToken });

    const healthz = await request(app).get("/healthz");
    expect(healthz.status).toBe(200);

    const apiHealth = await request(app).get("/api/v1/health");
    expect(apiHealth.status).toBe(200);
    expect(verifyToken).not.toHaveBeenCalled();
  });
});
