import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

interface WorkflowStep {
  name?: string;
  run?: string;
  env?: Record<string, string>;
}

interface WorkflowJob {
  steps?: WorkflowStep[];
  permissions?: Record<string, string>;
  needs?: string | string[];
}

interface WorkflowDoc {
  jobs?: Record<string, WorkflowJob>;
}

interface DependabotUpdate {
  "package-ecosystem": string;
  groups?: Record<string, unknown>;
}

interface DependabotDoc {
  updates?: DependabotUpdate[];
}

interface TsConfigDoc {
  include?: string[];
}

interface PackageJsonDoc {
  scripts?: Record<string, string>;
}

const readFile = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");

const collectRunBlocks = (workflowPath: string): Array<{ jobId: string; stepName: string; run: string }> => {
  const doc = yaml.load(readFile(workflowPath)) as WorkflowDoc;
  const blocks: Array<{ jobId: string; stepName: string; run: string }> = [];
  for (const [jobId, job] of Object.entries(doc.jobs ?? {})) {
    for (const step of job.steps ?? []) {
      if (typeof step.run === "string") {
        blocks.push({ jobId, stepName: step.name ?? "<unnamed>", run: step.run });
      }
    }
  }
  return blocks;
};

describe("CI Workflow Hardening (Items 10-15 + Audit Lot A-C)", () => {
  it("forbids direct GitHub Actions expression interpolation inside shell run blocks", () => {
    for (const workflowPath of [
      ".github/workflows/ci.yml",
      ".github/workflows/deploy-production.yml",
      ".github/workflows/trivy-scheduled-scan.yml",
    ]) {
      const blocks = collectRunBlocks(workflowPath);
      expect(blocks.length, `${workflowPath} should contain run steps`).toBeGreaterThan(0);
      for (const block of blocks) {
        expect(
          block.run,
          `Direct \${{ }} interpolation found in ${workflowPath} (${block.jobId} / ${block.stepName})`
        ).not.toContain("${{");
      }
    }
  });

  it("restricts k6 staging load test target URL and uploads unit coverage only on success", () => {
    const ci = readFile(".github/workflows/ci.yml");
    expect(ci).toContain(
      'if [[ "${target_url}" != "https://olmart-staging-207154734313.europe-west2.run.app" ]]; then'
    );
    expect(ci).toContain("if: ${{ success() && steps.run-unit-shard.outcome == 'success' }}");
    expect(ci).toContain('run: node scripts/run-ci-unit-shards.mjs --shard="${SHARD_INDEX}/3"');
    expect(ci).toContain("EXPECT_APP_CHECK_ENFORCE: ${{ vars.STAGING_APP_CHECK_ENFORCE || 'false' }}");
    expect(ci).toContain("playwright-report-staging-live");
    expect(ci).not.toContain("name: build-artifacts");
    expect(ci).not.toContain("java-version: '25'");
  });

  it("disables lifecycle scripts in helper CI jobs, scheduled Trivy scan, and Dockerfile Stage 2", () => {
    const trivyScheduled = readFile(".github/workflows/trivy-scheduled-scan.yml");
    expect(trivyScheduled).toContain("npm ci --ignore-scripts");

    const ciDoc = yaml.load(readFile(".github/workflows/ci.yml")) as WorkflowDoc;
    for (const jobId of ["commitlint", "unit-test-coverage-merge", "docker-trivy-sbom"]) {
      const runCmds = (ciDoc.jobs?.[jobId]?.steps ?? []).map((s) => s.run ?? "").join("\n");
      expect(runCmds, `${jobId} must use npm ci --ignore-scripts`).toContain("npm ci --ignore-scripts");
    }

    const dockerfile = readFile("Dockerfile");
    expect(dockerfile).toContain("RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund");
    expect(dockerfile).not.toMatch(/^COPY\b.*\bserver\.ts\b/m);
  });

  it("isolates prod E2E without WIF creds, scans before push, and rolls back on failure or cancel", () => {
    const prodRaw = readFile(".github/workflows/deploy-production.yml");
    const prodDoc = yaml.load(prodRaw) as WorkflowDoc;
    const deployJob = prodDoc.jobs?.["deploy-production"];
    const e2eJob = prodDoc.jobs?.["post-deploy-e2e"];
    const rollbackJob = prodDoc.jobs?.["rollback-on-e2e-failure"];

    expect(deployJob).toBeDefined();
    expect(e2eJob).toBeDefined();
    expect(rollbackJob).toBeDefined();
    expect(e2eJob?.permissions?.["id-token"]).toBeUndefined();
    expect(prodRaw).not.toContain("project_id: original-micron-7sjh2");
    expect(prodRaw).toContain("project_id: ${{ env.PROD_PROJECT }}");
    expect(prodRaw).toContain("gh api --paginate");
    expect(prodRaw).toContain("job_non_success");
    expect(prodRaw).toContain("Trivy Scan of Exact Deploy Image");
    expect(prodRaw).toContain("playwright-report-production");
    expect(prodRaw).toContain("gcloud artifacts docker tags add");
    expect(prodRaw).toContain("if: ${{ (failure() || cancelled()) && steps.deploy-run.outputs.deploy_started == 'true'");
    expect(prodRaw).toContain("if: ${{ always() && needs.deploy-production.result == 'success' && needs.post-deploy-e2e.result != 'success'");
    expect(prodRaw).toContain("--format=json");

    // Ensure deploy-production never runs npm ci under WIF credentials
    const deployRuns = (deployJob?.steps ?? []).map((s) => s.run ?? "").join("\n");
    expect(deployRuns).not.toContain("npm ci");

    // Ensure Trivy scan executes before GCP WIF authentication
    const trivyIdx = prodRaw.indexOf("Trivy Scan of Exact Deploy Image");
    const authIdx = prodRaw.indexOf("Authenticate to Google Cloud via Workload Identity Federation");
    expect(trivyIdx).toBeGreaterThan(-1);
    expect(authIdx).toBeGreaterThan(trivyIdx);

    // Ensure docker-build step only tags commit SHA (never premature :latest)
    expect(prodRaw).not.toMatch(/tags:\s*\|\s*\n[^\n]*\n[^\n]*:latest/);
  });

  it("keys Playwright cache on exact Playwright version without cross-version restore-keys", () => {
    const pwAction = readFile(".github/actions/setup-playwright/action.yml");
    expect(pwAction).toContain("steps.pw-version.outputs.version");
    expect(pwAction).not.toContain("restore-keys:");
  });

  it("keeps e2e/critical.spec.ts free of console.log and checks real content on core routes", () => {
    const critical = readFile("e2e/critical.spec.ts");
    expect(critical).not.toContain("console.log");
    expect(critical).toContain("Uncaught page errors on /cart");
    expect(critical).toContain("Uncaught page errors on mobile /");
    expect(critical).toContain("Uncaught page errors on public pages");
  });

  it("groups Dependabot updates for npm, github-actions, and docker", () => {
    const dependabot = yaml.load(readFile(".github/dependabot.yml")) as DependabotDoc;
    const updates = dependabot.updates ?? [];
    for (const ecosystem of ["npm", "github-actions", "docker"]) {
      const entry = updates.find((item) => item["package-ecosystem"] === ecosystem);
      expect(entry, `Missing Dependabot entry for ${ecosystem}`).toBeDefined();
      expect(Object.keys(entry?.groups ?? {}).length, `Missing groups for ${ecosystem}`).toBeGreaterThan(0);
    }
  });

  it("enforces OTP_SECRET, process liveness, and live readiness probe in run-k6-smoke.sh", () => {
    const smokeScript = readFile("scripts/run-k6-smoke.sh");
    expect(smokeScript).toContain("EPHEMERAL_OTP_SECRET=");
    expect(smokeScript).toContain('OTP_SECRET="$EPHEMERAL_OTP_SECRET"');
    expect(smokeScript).toContain('kill -0 "$SERVER_PID"');
    expect(smokeScript).toContain("/api/v1/health/ready");
    expect(smokeScript).toContain('payload.firestoreCheck === "live"');
  });

  it("marks 429 as expected only on /api/v1/products in k6/load-test.js", () => {
    const loadTest = readFile("k6/load-test.js");
    const matches = loadTest.match(/responseCallback:\s*http\.expectedStatuses\(200,\s*429\)/g) ?? [];
    expect(matches).toHaveLength(1);
    const productsBlockIdx = loadTest.indexOf("/api/v1/products?limit=20");
    const callbackIdx = loadTest.indexOf("responseCallback: http.expectedStatuses(200, 429)");
    expect(productsBlockIdx).toBeGreaterThan(-1);
    expect(callbackIdx).toBeGreaterThan(productsBlockIdx);
    expect(callbackIdx - productsBlockIdx).toBeLessThan(200);
  });

  it("removes olmart-test-harness fallback and expands typecheck/lint coverage", () => {
    const setupTs = readFile("src/tests/setup.ts");
    expect(setupTs).not.toContain("olmart-test-harness");
    expect(setupTs).toContain("demo-olmart-test");

    const tsconfig = JSON.parse(readFile("tsconfig.json")) as TsConfigDoc;
    expect(tsconfig.include).toContain("server.core.ts");
    expect(tsconfig.include).toContain("e2e/**/*");

    const pkg = JSON.parse(readFile("package.json")) as PackageJsonDoc;
    const lintCmd = pkg.scripts?.lint ?? "";
    for (const target of ["e2e/**/*.ts", "playwright.config.ts", "vitest.config.ts", "vite.config.ts"]) {
      expect(lintCmd, `lint script must include ${target}`).toContain(target);
    }
  });

  it("keeps the pinned Node Alpine digest identical across Dockerfile and Cloud Build configs", () => {
    const digestRegex = /node:22\.24\.0-alpine@sha256:[0-9a-f]{64}/g;
    const dockerfileMatches = readFile("Dockerfile").match(digestRegex) ?? [];
    const prodCloudBuildMatches = readFile("cloudbuild.yaml").match(digestRegex) ?? [];
    const stagingCloudBuildMatches = readFile(".cloudbuild/staging.yaml").match(digestRegex) ?? [];

    expect(dockerfileMatches.length).toBe(2);
    expect(prodCloudBuildMatches.length).toBeGreaterThanOrEqual(1);
    expect(stagingCloudBuildMatches.length).toBeGreaterThanOrEqual(1);

    const uniqueDigests = new Set([
      ...dockerfileMatches,
      ...prodCloudBuildMatches,
      ...stagingCloudBuildMatches,
    ]);
    expect(uniqueDigests.size).toBe(1);
  });
});
