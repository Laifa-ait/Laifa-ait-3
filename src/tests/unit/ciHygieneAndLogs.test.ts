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

  const extractWorkflowJobBlock = (yamlContent: string, jobId: string): string => {
    const lines = yamlContent.split(/\r?\n/);
    const header = `  ${jobId}:`;
    const startIdx = lines.findIndex((line) => line === header);
    if (startIdx === -1) return "";
    let endIdx = lines.length;
    for (let i = startIdx + 1; i < lines.length; i += 1) {
      if (/^ {2}[a-zA-Z0-9_-]+:$/.test(lines[i])) {
        endIdx = i;
        break;
      }
    }
    return lines.slice(startIdx, endIdx).join("\n");
  };

  const assertAllUsesPinned = (yamlContent: string): void => {
    const usesMatches = [...yamlContent.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)].map((m) => m[1]);
    expect(usesMatches.length).toBeGreaterThan(0);
    for (const ref of usesMatches) {
      if (ref.startsWith("./.github/actions/")) continue;
      expect(ref, `Action must be pinned to a 40-char commit SHA: ${ref}`).toMatch(/@[0-9a-f]{40}$/);
    }
  };

  it("enforces pinned actions, emulator-free shards, Trivy gate, and npx --no-install across CI", () => {
    const ci = fs.readFileSync(path.resolve(process.cwd(), ".github/workflows/ci.yml"), "utf8");
    const pwAction = fs.readFileSync(
      path.resolve(process.cwd(), ".github/actions/setup-playwright/action.yml"),
      "utf8"
    );

    expect(ci).toContain("npx --no-install firebase emulators:exec");
    expect(ci).toContain("path: ~/.cache/firebase/emulators");
    expect(ci).not.toContain("FIREBASE_TEST_PROJECT_ID: olmart-test-harness");
    expect(ci).toContain("FIREBASE_TEST_PROJECT_ID: demo-olmart-test");
    expect(ci).toContain("uses: ./.github/actions/setup-playwright");

    assertAllUsesPinned(ci);
    assertAllUsesPinned(pwAction);

    const buildJob = extractWorkflowJobBlock(ci, "lint-typecheck-build");
    expect(buildJob.length).toBeGreaterThan(0);
    expect(buildJob).not.toContain("emulators:exec");
    expect(buildJob).not.toContain("setup-java");

    const unitJob = extractWorkflowJobBlock(ci, "unit-test-shards");
    expect(unitJob.length).toBeGreaterThan(0);
    expect(unitJob).toContain("shard: [1, 2, 3]");
    expect(unitJob).toContain("ALLOW_TESTS_WITHOUT_EMULATOR: 'true'");
    expect(unitJob).toContain("id: run-unit-shard");
    expect(unitJob).toContain("steps.run-unit-shard.outcome != 'skipped'");
    expect(unitJob).toContain("node scripts/run-ci-unit-shards.mjs --shard=${{ matrix.shard }}/3");
    expect(unitJob).not.toContain("emulators:exec");
    expect(unitJob).not.toContain("setup-java");

    const trivyJob = extractWorkflowJobBlock(ci, "docker-trivy-sbom");
    expect(trivyJob).toContain("unit-test-shards");

    const deployCheckJob = extractWorkflowJobBlock(ci, "cloud-run-health-check");
    expect(deployCheckJob).toMatch(/needs:\s*\[[^\]]*\bdocker-trivy-sbom\b[^\]]*\]/);

    const bareNpxInYaml = [...`${ci}\n${pwAction}`.matchAll(/(?<!command -v )\bnpx\s+(?!--no-install\b)\S+/g)];
    expect(bareNpxInYaml).toHaveLength(0);

    for (const relScript of [
      "scripts/run-ci-unit-shards.mjs",
      "scripts/run-emulator-suites.mjs",
      "scripts/run-build-suites.mjs",
    ]) {
      const scriptSrc = fs.readFileSync(path.resolve(process.cwd(), relScript), "utf8");
      expect(scriptSrc, `${relScript} must pass --no-install`).toContain("'--no-install'");
      expect(scriptSrc, `${relScript} must pass vitestArgs to spawnSync`).not.toMatch(
        /spawnSync\(\s*['"]npx['"]\s*,\s*(?!vitestArgs\b)\S/
      );
      expect(scriptSrc, `${relScript} must begin vitestArgs with --no-install`).toMatch(
        /const vitestArgs = \[\s*'--no-install'/
      );
    }

    const discoverSrc = fs.readFileSync(path.resolve(process.cwd(), "scripts/discover-test-suites.mjs"), "utf8");
    expect(discoverSrc).toContain("src/tests/cloudRunDeploymentResilience.test.ts");
    expect(buildJob).toContain("node scripts/run-build-suites.mjs");
    expect(buildJob).toContain("dist/");
    expect(buildJob).toContain("dist-server/");

    const commitlintJob = extractWorkflowJobBlock(ci, "commitlint");
    expect(commitlintJob).toContain("github.event_name == 'push'");

    const mergeJob = extractWorkflowJobBlock(ci, "unit-test-coverage-merge");
    expect(mergeJob.length).toBeGreaterThan(0);
    expect(mergeJob).toContain("node scripts/merge-coverage-reports.mjs");
    expect(deployCheckJob).toMatch(/needs:\s*\[[^\]]*\bunit-test-coverage-merge\b[^\]]*\]/);
    expect(deployCheckJob).not.toContain("remote_ready=false");

    const prodCheckJob = extractWorkflowJobBlock(ci, "primary-cloud-run-health-check");
    expect(prodCheckJob.length).toBeGreaterThan(0);
    expect(prodCheckJob).not.toContain("remote_ready=false");

    const k6Job = extractWorkflowJobBlock(ci, "k6-staging-load-test");
    expect(k6Job).toContain("/api/v1/health/ready");
  });
});
