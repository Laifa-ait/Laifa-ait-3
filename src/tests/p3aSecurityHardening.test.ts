import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

describe("P3-A Security Hardening & P3-C Deletion Guardrails", () => {
  it("does not mount auth2faRouter or duplicate publicSponsoredCampaignRouter in core.routes.ts", () => {
    const coreRoutes = read("src/domains/core.routes.ts");
    expect(coreRoutes).not.toContain("auth2faRouter");
    expect(coreRoutes).not.toContain('router.use("/api/v1/public", publicSponsoredCampaignRouter)');
    expect(coreRoutes).toContain('router.use("/api/v1/public/sponsored", publicSponsoredCampaignRouter)');
  });

  it("sanitizes newsletter HTML content and escapes block fields in adminMarketing.routes.ts", () => {
    const src = read("src/domains/admin/routes/adminMarketing.routes.ts");
    expect(src).toContain("DOMPurify.sanitize");
    expect(src).toContain("escapeNewsletterHtml");
    expect(src).toContain("sanitizeNewsletterImageUrl");
    expect(src).not.toContain('`<img src="${b.content}"');
    expect(src).not.toContain("`<h2>${b.content || \"\"}</h2>`");
  });

  it("hardens notification.routes.ts with strictLimiter, Zod, DEFAULT_GEMINI_MODEL, and generic 500 error", () => {
    const src = read("src/domains/notifications/notification.routes.ts");
    expect(src).toContain("strictLimiter");
    expect(src).toContain("sendNotificationSchema");
    expect(src).toContain("DEFAULT_GEMINI_MODEL");
    expect(src).not.toContain("gemini-2.0-flash");
    expect(src).toContain('error: "Erreur interne lors de la création de la notification."');
  });

  it("protects /admin/translate-commit against prototype pollution and adds require2FA on /admin/generate-newsletter", () => {
    const src = read("src/domains/ai/ai.routes.ts");
    expect(src).toContain("translateCommitSchema");
    expect(src).toContain("FORBIDDEN_TRANSLATION_KEYS");
    expect(src).toContain('"/admin/generate-newsletter",\n  authenticateToken,\n  authorizeAdmin,\n  require2FA,');
  });

  it("hardens olmaUnivers.routes.ts with require2FA, strictLimiter, Zod strict schema, and real 500 error on failed waitlist write", () => {
    const src = read("src/domains/olmaUnivers/olmaUnivers.routes.ts");
    expect(src).toContain('olmaUniversRouter.use("/admin/univers", authenticateToken, authorizeAdmin, require2FA)');
    expect(src).toContain('olmaUniversRouter.post("/univers/apps/:id/notify", strictLimiter');
    expect(src).toContain(".strict()");
    expect(src).not.toContain("Inscription enregistrée en mode hors-ligne");
  });

  it("defines composite indexes for newsletter_subscribers cursor pagination", () => {
    const parsed = JSON.parse(read("firestore.indexes.json")) as {
      indexes: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string; order: string }> }>;
    };
    const nsIndexes = parsed.indexes.filter((idx) => idx.collectionGroup === "newsletter_subscribers");
    expect(nsIndexes.length).toBeGreaterThanOrEqual(2);
    const sigs = nsIndexes.map((idx) => idx.fields.map((f) => `${f.fieldPath}:${f.order}`).join(","));
    expect(sigs).toContain("active:ASCENDING,__name__:ASCENDING");
    expect(sigs).toContain("active:ASCENDING,segment:ASCENDING,__name__:ASCENDING");
  });

  it("captures Sentry exceptions deterministically inside globalErrorMiddleware in app.ts", () => {
    const appSrc = read("app.ts");
    expect(appSrc).toContain("sentryInstance.captureException(err");
    expect(appSrc).not.toContain("Sentry.setupExpressErrorHandler(app)");
    expect(appSrc).not.toContain("isCloudRunInstance");
  });

  it("removes fabricated CMD-2026-001 fallback row from useWorkspaceActions.ts", () => {
    const src = read("src/components/Admin/hooks/useWorkspaceActions.ts");
    expect(src).not.toContain("CMD-2026-001");
    expect(src).not.toContain("Boutique Artisanat Algérois");
    expect(src).not.toContain("0555123456");
  });

  it("uses atomic FieldValue.increment(1) in auto.service.ts", () => {
    const src = read("src/domains/auto/auto.service.ts");
    expect(src).toContain("admin.firestore.FieldValue.increment(1)");
    expect(src).not.toContain("(data.viewCount || 0) + 1");
  });

  it("preserves src/utils/suppressWarnings.ts as requested in P3-C exclusions", () => {
    expect(fs.existsSync(path.join(ROOT, "src/utils/suppressWarnings.ts"))).toBe(true);
    const gitignore = read(".gitignore");
    expect(gitignore.split(/\r?\n/).map((line) => line.trim())).toContain("bun.lock");
  });

  it("uses checkRevoked=true for Bearer tokens and removes external QR/placeholder URLs", () => {
    const authSrc = read("src/middlewares/auth.ts");
    expect(authSrc).toContain("verifyIdToken(idToken, true)");
    expect(authSrc).not.toContain("verifyIdToken(idToken, false)");

    const qrSrc = read("src/pages/Seller/StoreBuilder/components/preview/PreviewQrModal.tsx");
    expect(qrSrc).toContain("QRCodeSVG");
    expect(qrSrc).not.toContain("api.qrserver.com");

    const sponsSrc = read("src/pages/Admin/SponsorshipsAdmin.tsx");
    expect(sponsSrc).not.toContain("via.placeholder.com");

    const cardSrc = read("src/pages/Seller/components/SellerProductCard.tsx");
    expect(cardSrc).not.toContain("placehold.co");

    const cspSrc = read("src/middlewares/cspReporter.ts");
    expect(cspSrc).not.toContain("api.qrserver.com");
    expect(cspSrc).not.toContain("transparenttextures.com");
  });
});
