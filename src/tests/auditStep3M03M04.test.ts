import { describe, it, expect, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import {
  shouldRecordSponsorshipEvent,
  clearSponsorshipDedupCacheForTests,
  getSponsorshipDedupCacheSizeForTests,
  SPONSORSHIP_DEDUP_TTL_MS,
  MAX_SPONSORSHIP_DEDUP_ENTRIES,
} from "../domains/marketing/analytics.routes";
import { isPublicShopCouponVisible } from "../domains/seller/shopPublic.routes";

describe("Audit Remediation — Étape 3 (M-03 & M-04)", () => {
  beforeEach(() => {
    clearSponsorshipDedupCacheForTests();
  });

  describe("M-03: Sponsorship Analytics Anti-Inflation Deduplication (60s TTL & Bounded Memory)", () => {
    it("autorise le premier événement et bloque les doublons (même IP + productId + action) pendant la fenêtre TTL de 60s", () => {
      const baseTime = 1_700_000_000_000;
      expect(shouldRecordSponsorshipEvent("197.200.10.1", "prod_101", "impression", baseTime)).toBe(true);
      expect(shouldRecordSponsorshipEvent("197.200.10.1", "prod_101", "impression", baseTime + 15_000)).toBe(false);
      expect(shouldRecordSponsorshipEvent("197.200.10.1", "prod_101", "impression", baseTime + 59_999)).toBe(false);
    });

    it("autorise un nouvel événement après expiration du TTL de 60s ou pour une action / produit / IP distincts", () => {
      const baseTime = 1_700_000_000_000;
      expect(shouldRecordSponsorshipEvent("197.200.10.1", "prod_101", "impression", baseTime)).toBe(true);
      expect(shouldRecordSponsorshipEvent("197.200.10.1", "prod_101", "click", baseTime + 500)).toBe(true);
      expect(shouldRecordSponsorshipEvent("197.200.10.1", "prod_202", "impression", baseTime + 500)).toBe(true);
      expect(shouldRecordSponsorshipEvent("197.200.10.2", "prod_101", "impression", baseTime + 500)).toBe(true);

      // Après expiration des 60s
      expect(
        shouldRecordSponsorshipEvent("197.200.10.1", "prod_101", "impression", baseTime + SPONSORSHIP_DEDUP_TTL_MS + 1)
      ).toBe(true);
    });

    it("maintient une taille mémoire strictement bornée (MAX_SPONSORSHIP_DEDUP_ENTRIES) sans fuite mémoire", () => {
      const baseTime = 1_700_000_000_000;
      for (let i = 0; i < MAX_SPONSORSHIP_DEDUP_ENTRIES + 120; i += 1) {
        shouldRecordSponsorshipEvent(`10.0.0.${i}`, `prod_${i}`, "impression", baseTime);
      }
      expect(getSponsorshipDedupCacheSizeForTests()).toBeLessThanOrEqual(MAX_SPONSORSHIP_DEDUP_ENTRIES);
    });
  });

  describe("M-04: Filtrage des coupons privés & Masquage des error.message sur HTTP 500", () => {
    it("exclut les coupons privés (isPrivate === true ou isPublic === false) de la vitrine publique", () => {
      expect(isPublicShopCouponVisible({ code: "PUBLIC10", isActive: true })).toBe(true);
      expect(isPublicShopCouponVisible({ code: "PUBLIC20", isActive: true, isPrivate: false, isPublic: true })).toBe(true);
      expect(isPublicShopCouponVisible({ code: "VIP_SECRET", isActive: true, isPrivate: true })).toBe(false);
      expect(isPublicShopCouponVisible({ code: "HIDDEN_PROMO", isActive: true, isPublic: false })).toBe(false);
    });

    it("garantit qu'aucune réponse HTTP 500 dans shopPublic.routes.ts et les sous-routeurs adminSystem n'expose error.message ou err.message au client", () => {
      const filesToAudit = [
        "src/domains/seller/shopPublic.routes.ts",
        "src/domains/admin/routes/adminSystem.routes.ts",
        "src/domains/admin/routes/adminSystem.helpers.ts",
        "src/domains/admin/routes/adminSystemTelemetryAndTranslations.routes.ts",
        "src/domains/admin/routes/adminSystemUsers.routes.ts",
        "src/domains/admin/routes/adminSystemUsersBulkAndDelete.routes.ts",
        "src/domains/admin/routes/adminSystemAuditAndSearch.routes.ts",
      ];

      const status500WithErrorMessageRegex = /status\(500\)\.json\([^)]*(?:error|err)\.message/;
      for (const relPath of filesToAudit) {
        const src = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
        expect(src, `Fuite error.message détectée dans ${relPath}`).not.toMatch(status500WithErrorMessageRegex);
      }
    });
  });

  describe("M-01 & M-07: Alignement Firestore unifié & Découpage modulaire (<250 lignes)", () => {
    it("M-01: aligne firebase.json, Dockerfile, cloudbuild.yaml, storage.rules, src/lib/firebase.ts et src/config/firebase-admin.ts sur la base active ai-studio-217f6d79-c758-4e14-845d-737228cd3915", () => {
      const targetDbId = "ai-studio-217f6d79-c758-4e14-845d-737228cd3915";
      const files = [
        "firebase.json",
        "Dockerfile",
        "cloudbuild.yaml",
        "storage.rules",
        "src/lib/firebase.ts",
        "src/config/firebase-admin.ts",
      ];
      for (const relPath of files) {
        const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
        expect(content, `Base active ${targetDbId} absente dans ${relPath}`).toContain(targetDbId);
      }
      const cloudbuild = fs.readFileSync(path.join(process.cwd(), "cloudbuild.yaml"), "utf8");
      const storageRules = fs.readFileSync(path.join(process.cwd(), "storage.rules"), "utf8");
      expect(cloudbuild).toContain(`FIREBASE_DATABASE_ID=${targetDbId}`);
      expect(storageRules).not.toContain("/databases/(default)/documents/");
    });

    it("M-07: maintient tous les modules découpés d'adminSystem sous la limite stricte de 250 lignes", () => {
      const adminSystemModules = [
        "src/domains/admin/routes/adminSystem.routes.ts",
        "src/domains/admin/routes/adminSystem.helpers.ts",
        "src/domains/admin/routes/adminSystemTelemetryAndTranslations.routes.ts",
        "src/domains/admin/routes/adminSystemUsers.routes.ts",
        "src/domains/admin/routes/adminSystemUsersBulkAndDelete.routes.ts",
        "src/domains/admin/routes/adminSystemAuditAndSearch.routes.ts",
      ];
      for (const relPath of adminSystemModules) {
        const lines = fs.readFileSync(path.join(process.cwd(), relPath), "utf8").split("\n").length;
        expect(lines, `${relPath} dépasse 250 lignes (${lines})`).toBeLessThanOrEqual(250);
      }
    });
  });
});
