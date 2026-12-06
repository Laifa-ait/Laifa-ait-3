import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  FIRESTORE_DATABASES,
  PRODUCTION_FIRESTORE_DATABASE_ID,
  PRODUCTION_FIRESTORE_PROJECT_ID,
  STAGING_FIRESTORE_DATABASE_ID,
  STAGING_FIRESTORE_PROJECT_ID,
  TEST_FIRESTORE_DATABASE_ID,
  TEST_FIRESTORE_PROJECT_ID,
  validateFirestoreProjectDatabasePair,
} from "../config/firestoreDatabase";
import { db } from "../config/firebase-admin";
import { getTargetDb } from "../domains/marketing/analytics.routes";

describe("Option B — Firestore (projectId, databaseId) pair validation", () => {
  describe("1. Valid configured pairs", () => {
    it("accepts the configured production (projectId, databaseId) pair", () => {
      const result = validateFirestoreProjectDatabasePair(
        PRODUCTION_FIRESTORE_PROJECT_ID,
        PRODUCTION_FIRESTORE_DATABASE_ID
      );
      expect(result).toEqual({
        environment: "production",
        projectId: FIRESTORE_DATABASES.production.projectId,
        databaseId: FIRESTORE_DATABASES.production.databaseId,
      });
    });

    it("accepts the configured staging (projectId, databaseId) pair", () => {
      const result = validateFirestoreProjectDatabasePair(
        STAGING_FIRESTORE_PROJECT_ID,
        STAGING_FIRESTORE_DATABASE_ID
      );
      expect(result).toEqual({
        environment: "staging",
        projectId: FIRESTORE_DATABASES.staging.projectId,
        databaseId: FIRESTORE_DATABASES.staging.databaseId,
      });
    });

    it("trims surrounding whitespace on valid pairs", () => {
      const result = validateFirestoreProjectDatabasePair(
        `  ${PRODUCTION_FIRESTORE_PROJECT_ID}  `,
        `  ${PRODUCTION_FIRESTORE_DATABASE_ID}  `
      );
      expect(result.environment).toBe("production");
      expect(result.projectId).toBe(PRODUCTION_FIRESTORE_PROJECT_ID);
      expect(result.databaseId).toBe(PRODUCTION_FIRESTORE_DATABASE_ID);
    });
  });

  describe("2. Unknown projectId (fail-closed)", () => {
    it("rejects an unknown projectId in production/staging mode", () => {
      expect(() =>
        validateFirestoreProjectDatabasePair("unknown-gcp-project", "(default)")
      ).toThrow(/Unknown Firestore projectId "unknown-gcp-project"/);
    });

    it("rejects the test projectId when isTestOrEmulator is false", () => {
      expect(() =>
        validateFirestoreProjectDatabasePair(TEST_FIRESTORE_PROJECT_ID, TEST_FIRESTORE_DATABASE_ID, {
          isTestOrEmulator: false,
        })
      ).toThrow(/Unknown Firestore projectId/);
    });

    it("rejects empty projectId or empty databaseId", () => {
      expect(() => validateFirestoreProjectDatabasePair("", PRODUCTION_FIRESTORE_DATABASE_ID)).toThrow(
        /must be non-empty/
      );
      expect(() => validateFirestoreProjectDatabasePair(PRODUCTION_FIRESTORE_PROJECT_ID, "   ")).toThrow(
        /must be non-empty/
      );
    });
  });

  describe("3. Mismatched (projectId, databaseId) pairs (fail-closed)", () => {
    it("rejects production projectId paired with (default) databaseId", () => {
      expect(() =>
        validateFirestoreProjectDatabasePair(PRODUCTION_FIRESTORE_PROJECT_ID, "(default)")
      ).toThrow(/pair mismatch for production project/);
    });

    it("rejects staging projectId paired with production named databaseId", () => {
      expect(() =>
        validateFirestoreProjectDatabasePair(STAGING_FIRESTORE_PROJECT_ID, PRODUCTION_FIRESTORE_DATABASE_ID)
      ).toThrow(/pair mismatch for staging project/);
    });

    it("still rejects a mismatched production pair even when isTestOrEmulator is true", () => {
      expect(() =>
        validateFirestoreProjectDatabasePair(PRODUCTION_FIRESTORE_PROJECT_ID, "(default)", {
          isTestOrEmulator: true,
        })
      ).toThrow(/pair mismatch for production project/);
    });
  });

  describe("4. Test and emulator environment", () => {
    it("accepts the configured test project with (default) when isTestOrEmulator is true", () => {
      const result = validateFirestoreProjectDatabasePair(
        TEST_FIRESTORE_PROJECT_ID,
        TEST_FIRESTORE_DATABASE_ID,
        { isTestOrEmulator: true }
      );
      expect(result).toEqual({
        environment: "test",
        projectId: TEST_FIRESTORE_PROJECT_ID,
        databaseId: TEST_FIRESTORE_DATABASE_ID,
      });
    });

    it("accepts custom emulator harness projectIds paired with (default) in test/emulator mode", () => {
      const result = validateFirestoreProjectDatabasePair("olmart-test-harness", "(default)", {
        isTestOrEmulator: true,
      });
      expect(result).toEqual({
        environment: "test",
        projectId: "olmart-test-harness",
        databaseId: "(default)",
      });
    });

    it("accepts valid production pair when running container against Firestore emulator", () => {
      const result = validateFirestoreProjectDatabasePair(
        PRODUCTION_FIRESTORE_PROJECT_ID,
        PRODUCTION_FIRESTORE_DATABASE_ID,
        { isTestOrEmulator: true }
      );
      expect(result.environment).toBe("production");
    });

    it("rejects test project paired with production named databaseId even in test/emulator mode", () => {
      expect(() =>
        validateFirestoreProjectDatabasePair(TEST_FIRESTORE_PROJECT_ID, PRODUCTION_FIRESTORE_DATABASE_ID, {
          isTestOrEmulator: true,
        })
      ).toThrow(/pair mismatch for test project/);
    });
  });

  describe("5. Centralized db enforcement & analytics.routes.ts cleanup", () => {
    it("getTargetDb() returns the centralized db instance directly", () => {
      expect(getTargetDb()).toBe(db);
    });

    it("analytics.routes.ts no longer imports getFirestore or re-derives database IDs", () => {
      const analyticsSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/domains/marketing/analytics.routes.ts"),
        "utf8"
      );
      expect(analyticsSrc).not.toContain("firebase-admin/firestore");
      expect(analyticsSrc).not.toContain("PRODUCTION_FIRESTORE_DATABASE_ID");
      expect(analyticsSrc).not.toContain("TEST_FIRESTORE_DATABASE_ID");
    });

    it("firebase-admin.ts invokes validateFirestoreProjectDatabasePair during setupFirestore", () => {
      const adminSrc = fs.readFileSync(
        path.resolve(process.cwd(), "src/config/firebase-admin.ts"),
        "utf8"
      );
      expect(adminSrc).toContain("validateFirestoreProjectDatabasePair(");
    });
  });
});
