import { describe, it, expect, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import type { Request, Response } from "express";
import {
  DEFAULT_COMMISSION_RATE,
  normalizeCommissionRate,
  assertValidAdminCommissionRate,
  calculateCommissionBreakdown,
  resolveCommissionHierarchy,
} from "../utils/money";
import { helmetMiddleware } from "../middlewares/security";
import { extractClientIp } from "../domains/marketing/analytics.routes";

describe("Audit Review Remediations (C-3, H-7, C-1/H-2, H-11/M-3, M-9, M-12, M-15, M-25, H-9, M-6)", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAllowPreview = process.env.ALLOW_PREVIEW_ORIGINS;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalAllowPreview === undefined) {
      delete process.env.ALLOW_PREVIEW_ORIGINS;
    } else {
      process.env.ALLOW_PREVIEW_ORIGINS = originalAllowPreview;
    }
  });

  describe("C-3: Normalisation des taux de commission & calcul fail-closed", () => {
    it("convertit correctement un taux stocké en pourcentage (5 = 5%) sur une commande de 10 000 DA", () => {
      const breakdown = calculateCommissionBreakdown(10_000, 5);
      expect(breakdown.rate).toBe(0.05);
      expect(breakdown.commissionAmount).toBe(500);
      expect(breakdown.sellerEarned).toBe(9_500);
    });

    it("préserve un taux déjà stocké en ratio (0.05 = 5%) sur une commande de 10 000 DA", () => {
      const breakdown = calculateCommissionBreakdown(10_000, 0.05);
      expect(breakdown.rate).toBe(0.05);
      expect(breakdown.commissionAmount).toBe(500);
      expect(breakdown.sellerEarned).toBe(9_500);
    });

    it("retombe sur 0% par défaut si le taux est absent, nul ou non numérique", () => {
      expect(normalizeCommissionRate(undefined)).toBe(DEFAULT_COMMISSION_RATE);
      expect(normalizeCommissionRate(null)).toBe(DEFAULT_COMMISSION_RATE);
      expect(normalizeCommissionRate(0)).toBe(DEFAULT_COMMISSION_RATE);
      expect(normalizeCommissionRate(-5)).toBe(DEFAULT_COMMISSION_RATE);
      expect(normalizeCommissionRate(Number.NaN)).toBe(DEFAULT_COMMISSION_RATE);
    });

    it("bloque fail-closed tout taux hors bornes (> 100%) sans jamais écraser sellerEarned à 0", () => {
      expect(() => normalizeCommissionRate(150)).toThrow(/hors bornes/i);
      expect(() => calculateCommissionBreakdown(10_000, 150)).toThrow(/hors bornes/i);
      expect(() => assertValidAdminCommissionRate(-1)).toThrow(/invalide/i);
      expect(() => assertValidAdminCommissionRate(101)).toThrow(/invalide/i);
      expect(assertValidAdminCommissionRate(12.5)).toBe(12.5);
    });

    it("vérifie que orderPlacement.service.ts et orderStatus.service.ts utilisent calculateCommissionBreakdown sans Math.max(0, net - commission)", () => {
      const placementSrc = fs.readFileSync(
        path.join(process.cwd(), "src/domains/order/services/orderPlacement.service.ts"),
        "utf8"
      );
      const statusSrc = fs.readFileSync(
        path.join(process.cwd(), "src/domains/order/services/orderStatus.service.ts"),
        "utf8"
      );
      expect(placementSrc).toContain("calculateCommissionBreakdown");
      expect(placementSrc).toContain("resolveCommissionHierarchy");
      expect(placementSrc).toContain("getCachedCategoryCommissions");
      expect(statusSrc).toContain("calculateCommissionBreakdown");
      expect(placementSrc).not.toContain("Math.max(0, netMerchandise - commissionAmount)");
      expect(statusSrc).not.toContain("Math.max(0, netMerchandise - commissionAmount)");
    });

    it("applique strictement la hiérarchie vendeur > catégorie > global (0%) via resolveCommissionHierarchy", () => {
      expect(resolveCommissionHierarchy({ sellerRate: 8, categoryRate: 5 })).toBe(0.08);
      expect(resolveCommissionHierarchy({ sellerRate: undefined, categoryRate: 5 })).toBe(0.05);
      expect(resolveCommissionHierarchy({ sellerRate: 0, categoryRate: 0.06 })).toBe(0.06);
      expect(resolveCommissionHierarchy({ sellerRate: undefined, categoryRate: undefined })).toBe(DEFAULT_COMMISSION_RATE);
    });
  });

  describe("H-7: Verrouillage des champs d'escrow et de versement dans firestore.rules", () => {
    it("interdit la modification client de confirmedByBuyer et des champs financiers sur orders/{orderId}", () => {
      const rules = fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");
      const ordersSectionMatch = rules.match(/match \/orders\/\{orderId\}[\s\S]*?allow delete: if isAdmin\(\);/);
      expect(ordersSectionMatch).not.toBeNull();
      const ordersSection = ordersSectionMatch?.[0] ?? "";

      const requiredProtectedKeys = [
        "'confirmedByBuyer'",
        "'confirmedByBuyerAt'",
        "'deliveryPhoto'",
        "'payoutAmount'",
        "'sellerEarned'",
        "'commissionAmount'",
        "'commissionRateApplied'",
        "'escrowReleasedAt'",
        "'disputeStatus'",
      ];

      for (const key of requiredProtectedKeys) {
        expect(ordersSection, `Clé critique manquante dans firestore.rules: ${key}`).toContain(key);
      }
    });
  });

  describe("C-1 & H-2: Durcissement CSP production (frame-ancestors & connect-src)", () => {
    it("supprime les wildcards Google/AI Studio de frame-ancestors et ws:/wss: nus de connect-src en production stricte", () => {
      process.env.NODE_ENV = "production";
      delete process.env.ALLOW_PREVIEW_ORIGINS;

      const headers: Record<string, string> = {};
      const req = { headers: {} } as unknown as Request;
      const res = {
        setHeader: (name: string, value: string) => {
          headers[name.toLowerCase()] = value;
        },
        removeHeader: () => {},
        locals: { cspNonce: "prodNonceStrict==" },
      } as unknown as Response;

      helmetMiddleware(req, res, () => {});

      const csp = headers["content-security-policy"] || "";
      const frameAncestors = csp.split(";").find((d) => d.trim().startsWith("frame-ancestors")) || "";
      const connectSrc = csp.split(";").find((d) => d.trim().startsWith("connect-src")) || "";

      expect(frameAncestors).toContain("'self'");
      expect(frameAncestors).toContain("https://olmart.dz");
      expect(frameAncestors).not.toContain("*.google.com");
      expect(frameAncestors).not.toContain("*.googleusercontent.com");
      expect(frameAncestors).not.toContain("*.ai.studio");

      expect(connectSrc).toContain("wss://*.firebaseio.com");
      expect(connectSrc.split(/\s+/)).not.toContain("ws:");
      expect(connectSrc.split(/\s+/)).not.toContain("wss:");
    });
  });

  describe("H-11 & M-3: Anti-spoofing IP et durcissement de /api/v1/sponsorship/analytics/track", () => {
    it("ignore totalement l'en-tête x-forwarded-for forgé et utilise req.ip", () => {
      const spoofedReq = {
        ip: "197.200.55.12",
        headers: {
          "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        },
        socket: { remoteAddress: "10.0.0.1" },
      } as unknown as Request;

      expect(extractClientIp(spoofedReq)).toBe("197.200.55.12");
    });

    it("protège /api/v1/sponsorship/analytics/track par sponsorshipTrackLimiter et authenticateToken", () => {
      const src = fs.readFileSync(path.join(process.cwd(), "src/domains/marketing/analytics.routes.ts"), "utf8");
      expect(src).toContain("sponsorshipTrackLimiter");
      expect(src).toContain("authenticateToken");
      expect(src).not.toContain('req.headers["x-forwarded-for"]');
    });
  });

  describe("M-9, M-12, M-15, M-25, H-9 & M-6: Cohérence statuts, 2FA admin, hygiene & index", () => {
    it("M-9: écrit status 'return_requested' en minuscules dans OrderDisputeController et compte les statuts legacy dans adminRepository", () => {
      const disputeSrc = fs.readFileSync(
        path.join(process.cwd(), "src/domains/order/controllers/OrderDisputeController.ts"),
        "utf8"
      );
      const adminRepoSrc = fs.readFileSync(path.join(process.cwd(), "src/services/adminRepository.ts"), "utf8");
      expect(disputeSrc).toContain('status: "return_requested"');
      expect(disputeSrc).not.toContain("status: 'RETURN_REQUESTED'");
      expect(adminRepoSrc).toContain('"return_requested"');
    });

    it("M-12: applique require2FA sur l'ensemble des routeurs de mutation admin", () => {
      const expectedFiles = [
        "src/domains/admin/routes/adminSeller.routes.ts",
        "src/domains/admin/routes/adminProduct.routes.ts",
        "src/domains/admin/routes/adminCategory.routes.ts",
        "src/domains/admin/routes/adminBanner.routes.ts",
        "src/domains/admin/routes/adminMarketing.routes.ts",
        "src/domains/admin/routes/adminFirebaseCleanup.routes.ts",
        "src/domains/admin/routes/adminSeed.routes.ts",
        "src/domains/admin/routes/adminHomepageSections.routes.ts",
        "src/domains/admin/routes/adminHomepageVersions.routes.ts",
        "src/domains/admin/routes/adminSubscription.routes.ts",
        "src/domains/admin/routes/adminSystemUsers.routes.ts",
        "src/domains/admin/routes/adminOverview.routes.ts",
        "src/domains/admin/routes/adminAI.routes.ts",
        "src/domains/admin/routes/adminSystemTelemetryAndTranslations.routes.ts",
        "src/domains/admin/routes/adminSystemAuditAndSearch.routes.ts",
      ];
      for (const rel of expectedFiles) {
        const content = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
        expect(content, `require2FA absent dans ${rel}`).toContain("require2FA");
      }
    });

    it("M-15: supprime public/ws-filter.js et sa balise <script> dans index.html", () => {
      const html = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf8");
      expect(html).not.toContain("ws-filter.js");
      expect(fs.existsSync(path.join(process.cwd(), "public/ws-filter.js"))).toBe(false);
    });

    it("M-25 & F-2: garantit un Dockerfile épinglé par digest SHA256 sur la version exacte de .nvmrc, sans apk upgrade ni fallback npm install", () => {
      const dockerfile = fs.readFileSync(path.join(process.cwd(), "Dockerfile"), "utf8");
      const nvmrc = fs.readFileSync(path.join(process.cwd(), ".nvmrc"), "utf8").trim();
      const ciYml = fs.readFileSync(path.join(process.cwd(), ".github/workflows/ci.yml"), "utf8");
      const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as {
        engines?: { node?: string };
      };
      expect(nvmrc).toMatch(/^\d+\.\d+\.\d+$/);
      expect(dockerfile).not.toContain("apk upgrade");
      expect(dockerfile).not.toContain("|| npm install");
      expect(dockerfile).toContain("RUN npm ci --no-audit --no-fund");
      expect(dockerfile).toContain("RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund");
      const escapedVer = nvmrc.replace(/\./g, "\\.");
      const shaMatches = dockerfile.match(new RegExp(`FROM node:${escapedVer}-alpine@sha256:[a-f0-9]{64}`, "g")) || [];
      expect(shaMatches.length).toBeGreaterThanOrEqual(2);
      expect(pkg.engines?.node).toBe(nvmrc);
      expect(ciYml).toContain("node-version-file: '.nvmrc'");
      expect(ciYml).not.toContain("node-version: '22'");
    });

    it("H-3: impose FIREBASE_DATABASE_ID en production (fail-closed) et aligne firebase.json sur config/firestore-databases.json", () => {
      const adminCfg = fs.readFileSync(path.join(process.cwd(), "src/config/firebase-admin.ts"), "utf8");
      const fbJson = fs.readFileSync(path.join(process.cwd(), "firebase.json"), "utf8");
      const dbCfg = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), "config/firestore-databases.json"), "utf8")
      ) as { production: { databaseId: string } };
      expect(adminCfg).toContain("FIREBASE_DATABASE_ID must be explicitly configured in production");
      expect(fbJson).toContain(`"database": "${dbCfg.production.databaseId}"`);
    });

    it("H-9: n'expose plus error.message sur HTTP 500 dans aucun fichier de src/domains/", () => {
      const collectTsFiles = (dir: string): string[] => {
        const results: string[] = [];
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results.push(...collectTsFiles(full));
          } else if (entry.name.endsWith(".ts")) {
            results.push(full);
          }
        }
        return results;
      };

      const domainFiles = collectTsFiles(path.join(process.cwd(), "src/domains"));
      const leakRegex = /status\(500\)\.json\([^)\n]*(?:\.message|\+\s*(?:msg|message|errMsg|errorMessage|err|error)|:\s*(?:msg|message|errMsg|errorMessage)\b)/;
      for (const fullPath of domainFiles) {
        const content = fs.readFileSync(fullPath, "utf8");
        const rel = path.relative(process.cwd(), fullPath);
        expect(content, `Fuite error.message en HTTP 500 dans ${rel}`).not.toMatch(leakRegex);
      }
    });

    it("M-6: déclare les index composites requis pour sponsored_campaigns, user_store_follows, supportTickets et coupons", () => {
      const raw = fs.readFileSync(path.join(process.cwd(), "firestore.indexes.json"), "utf8");
      const parsed = JSON.parse(raw) as { indexes: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string }> }> };
      const groups = new Set(parsed.indexes.map((idx) => idx.collectionGroup));
      expect(groups.has("sponsored_campaigns")).toBe(true);
      expect(groups.has("user_store_follows")).toBe(true);
      expect(groups.has("supportTickets")).toBe(true);
      const hasSellerCouponsIdx = parsed.indexes.some(
        (idx) =>
          idx.collectionGroup === "coupons" &&
          idx.fields.some((f) => f.fieldPath === "sellerId") &&
          idx.fields.some((f) => f.fieldPath === "isActive")
      );
      expect(hasSellerCouponsIdx).toBe(true);
    });

    it("M-2 & H-11: protège /public/shops/:sellerId/coupons par publicCouponsLimiter + limit(20) et supprime x-forwarded-for dans shopPublic.routes.ts", () => {
      const src = fs.readFileSync(path.join(process.cwd(), "src/domains/seller/shopPublic.routes.ts"), "utf8");
      expect(src).toContain("publicCouponsLimiter");
      expect(src).toContain(".limit(20)");
      expect(src).not.toContain('req.headers["x-forwarded-for"]');
    });

    it("M-5: borne toutes les requêtes de secours de productCatalog.controller.ts (aucun .limit(200) ou .limit(250))", () => {
      const src = fs.readFileSync(
        path.join(process.cwd(), "src/domains/product/controllers/productCatalog.controller.ts"),
        "utf8"
      );
      expect(src).not.toContain(".limit(200)");
      expect(src).not.toContain(".limit(250)");
    });

    it("M-26: câble Firebase App Check (client + X-Firebase-AppCheck + middleware app.ts)", () => {
      const appSrc = fs.readFileSync(path.join(process.cwd(), "app.ts"), "utf8");
      const apiSrc = fs.readFileSync(path.join(process.cwd(), "src/lib/api.ts"), "utf8");
      const fbAuthSrc = fs.readFileSync(path.join(process.cwd(), "src/lib/firebaseAuth.ts"), "utf8");
      const fbSrc = fs.readFileSync(path.join(process.cwd(), "src/lib/firebase.ts"), "utf8");
      expect(appSrc).toContain("appCheckMiddleware");
      expect(apiSrc).toContain("X-Firebase-AppCheck");
      expect(fbAuthSrc).toContain("initializeClientAppCheck");
      expect(fbSrc).toContain("./firebaseAuth");
    });
  });
});

