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
    it("M-01: centralise l'ID Firestore dans config/firestore-databases.json, aligne firebase.json/storage.rules et interdit les doublons codés en dur", () => {
      const dbConfigRaw = fs.readFileSync(
        path.join(process.cwd(), "config/firestore-databases.json"),
        "utf8"
      );
      const dbConfig = JSON.parse(dbConfigRaw) as {
        production: { projectId: string; databaseId: string };
        staging: { projectId: string; databaseId: string };
        test: { projectId: string; databaseId: string };
      };

      const targetDbId = dbConfig.production.databaseId;
      expect(targetDbId).toBeTruthy();
      expect(targetDbId).not.toBe("(default)");
      expect(dbConfig.staging.projectId).toBe("olmart-staging-e2e");
      expect(dbConfig.staging.databaseId).toBe("(default)");

      // Declarative Firebase config files (cannot import JSON) must match the single source of truth
      const firebaseJson = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), "firebase.json"), "utf8")
      ) as { firestore?: { database?: string } };
      expect(firebaseJson.firestore?.database).toBe(targetDbId);

      const storageRules = fs.readFileSync(path.join(process.cwd(), "storage.rules"), "utf8");
      expect(storageRules).toContain(`/databases/${targetDbId}/documents/`);
      expect(storageRules).not.toContain("/databases/(default)/documents/");

      // Runtime, build, CI, and script files must consume the single source of truth (no hardcoded literal ID)
      const noDuplicateFiles = [
        "Dockerfile",
        "cloudbuild.yaml",
        ".cloudbuild/staging.yaml",
        ".github/workflows/ci.yml",
        "scripts/backup-firestore.ts",
        "scripts/setup-firestore-backup.sh",
        "src/lib/firebase.ts",
        "src/config/firebase-admin.ts",
        "src/domains/marketing/analytics.routes.ts",
      ];
      for (const relPath of noDuplicateFiles) {
        const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
        expect(content, `Doublon codé en dur interdit dans ${relPath}`).not.toContain(targetDbId);
      }

      // Backup script must explicitly pass --database
      const backupScript = fs.readFileSync(
        path.join(process.cwd(), "scripts/backup-firestore.ts"),
        "utf8"
      );
      expect(backupScript).toContain("`--database=${databaseId}`");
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
