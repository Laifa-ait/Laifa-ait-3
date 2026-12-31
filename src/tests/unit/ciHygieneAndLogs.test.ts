import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import { sanitizeVal, loggerInstance } from "../../utils/logger";
import { requestIdMiddleware } from "../../middlewares/requestId";
import { sendLowStockEmail, sendOrderConfirmationEmails } from "../../domains/order/services/orderEmailNotifier";

vi.mock("../../config/firebase-admin", () => ({
  db: { collection: () => ({ doc: () => ({ get: async () => ({ data: () => ({}) }) }) }) },
}));

describe("CI & Log Hygiene Regressions", () => {
  const prevSmtpUser = process.env.SMTP_USER;

  beforeEach(() => {
    delete process.env.SMTP_USER;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (prevSmtpUser !== undefined) process.env.SMTP_USER = prevSmtpUser;
    else delete process.env.SMTP_USER;
  });

  it("preserves tokenRole in sanitizeVal while redacting actual secrets and tokens", () => {
    const out = sanitizeVal({
      tokenRole: "admin",
      idToken: "secret-jwt",
      accessToken: "abc",
      csrfToken: "xyz",
      token: "raw",
      password: "pw",
      email: "user@example.com",
      apiSecret: "s",
    });

    expect(out.tokenRole).toBe("admin");
    expect(out.idToken).toBe("[REDACTED_PII]");
    expect(out.accessToken).toBe("[REDACTED_PII]");
    expect(out.csrfToken).toBe("[REDACTED_PII]");
    expect(out.token).toBe("[REDACTED_PII]");
    expect(out.password).toBe("[REDACTED_PII]");
    expect(out.email).toBe("[REDACTED_PII]");
    expect(out.apiSecret).toBe("[REDACTED_PII]");
  });

  it("preserves full route prefix (without query string) in Gateway HTTP log message", async () => {
    const infoSpy = vi.spyOn(loggerInstance, "info").mockImplementation(() => loggerInstance);
    const app = express();
    app.use(requestIdMiddleware);
    const router = express.Router();
    router.get("/listings", (_req, res) => {
      res.status(200).json({ ok: true });
    });
    app.use("/api/v1/auto", router);

    const res = await request(app).get("/api/v1/auto/listings?limit=5");
    expect(res.status).toBe(200);
    expect(infoSpy).toHaveBeenCalled();
    const [, msg] = infoSpy.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(msg).toContain("HTTP GET /api/v1/auto/listings -> 200");
    expect(msg).not.toContain("?limit=5");
  });

  it("skips empty recipient addresses in mock email notifier paths", async () => {
    const infoSpy = vi.spyOn(loggerInstance, "info").mockImplementation(() => loggerInstance);

    await sendLowStockEmail("", "Stock bas");
    await sendLowStockEmail("   ", "Stock bas");
    await sendOrderConfirmationEmails("", "Client", "ord_1", 1000, []);
    expect(infoSpy).not.toHaveBeenCalled();

    await sendOrderConfirmationEmails("buyer@olmart.dz", "Client", "ord_2", 1000, []);
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const [ctx] = infoSpy.mock.calls[0] as [Record<string, unknown>, string];
    expect(ctx.to).toBe("buyer@olmart.dz");
  });

  it("pins firebase-tools, caches emulators, aligns test projectId, and shards unit tests without emulator in ci.yml", () => {
    const ci = fs.readFileSync(path.resolve(process.cwd(), ".github/workflows/ci.yml"), "utf8");
    expect(ci).not.toMatch(/npx firebase emulators:exec/);
    expect(ci).toContain("npx --no-install firebase emulators:exec");
    expect(ci).toContain("path: ~/.cache/firebase/emulators");
    expect(ci).not.toContain("FIREBASE_TEST_PROJECT_ID: olmart-test-harness");
    expect(ci).toContain("FIREBASE_TEST_PROJECT_ID: demo-olmart-test");
    expect(ci).toContain("unit-test-shards:");
    expect(ci).toContain("shard: [1, 2, 3]");
    expect(ci).toContain("ALLOW_TESTS_WITHOUT_EMULATOR: 'true'");
    expect(ci).toContain("node scripts/run-ci-unit-shards.mjs --shard=${{ matrix.shard }}/3");
    const unitJobSection = ci.slice(ci.indexOf("unit-test-shards:"), ci.indexOf("docker-runtime-smoke:"));
    expect(unitJobSection).not.toContain("emulators:exec");
    expect(unitJobSection).not.toContain("setup-java");
    const buildJobSection = ci.slice(ci.indexOf("lint-typecheck-test-build:"), ci.indexOf("unit-test-shards:"));
    expect(buildJobSection).not.toContain("emulators:exec");
    expect(buildJobSection).not.toContain("setup-java");
  });
});
