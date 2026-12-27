import admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";
import path from "path";
import { safeLogger } from "../utils/logger";
import { initFirestoreWireMonitor } from "../utils/firestoreWireMonitor";
import {
  PRODUCTION_FIRESTORE_DATABASE_ID,
  PRODUCTION_FIRESTORE_PROJECT_ID,
  TEST_FIRESTORE_DATABASE_ID,
  resolveFirestorePreferRest,
  validateFirestoreProjectDatabasePair,
  type FirestoreTransportMode,
} from "./firestoreDatabase";

export enum FirebaseInitState {
  INITIALIZING = "INITIALIZING",
  READY = "READY",
  FAILED = "FAILED",
}

export let firebaseInitState: FirebaseInitState = FirebaseInitState.INITIALIZING;
export let firebaseInitError: string | null = null;
let firestoreTransportMode: FirestoreTransportMode = "grpc";
export const getFirestoreTransportMode = (): FirestoreTransportMode => firestoreTransportMode;
export const getFirebaseInitState = (): FirebaseInitState => firebaseInitState;
export const getFirebaseInitError = (): string | null => firebaseInitError;
export const isFirebaseReady = (): boolean => firebaseInitState === FirebaseInitState.READY && !!db;

/** Test helper to simulate Firebase initialization states during unit & resilience tests. */
export const setFirebaseInitStateForTesting = (state: FirebaseInitState, error: string | null = null): void => {
  firebaseInitState = state;
  firebaseInitError = error;
};

// Load Firebase Config
export let firebaseConfig: Record<string, string | number | boolean> = {};

const logDev = (msg: string) => {
  if (process.env.NODE_ENV !== "production") {
    safeLogger.debug(msg);
  }
};

try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } else {
    logDev(
      "[Firebase Config] ℹ️ firebase-applet-config.json is absent. Admin SDK initialization active."
    );
  }
} catch (err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  safeLogger.error("[Firebase Config] ❌ Unable to parse firebase-applet-config.json", { err: message });
  firebaseInitState = FirebaseInitState.FAILED;
  firebaseInitError = `Invalid firebase-applet-config.json: ${message}`;
}

// Initialize Firebase Admin
const isAiStudioSharedPreview = !process.env.VITEST && /^ais-pre-/i.test(String(process.env.K_SERVICE || ""));
const envProjectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.VITE_FIREBASE_PROJECT_ID ||
  (isAiStudioSharedPreview ? PRODUCTION_FIRESTORE_PROJECT_ID : undefined) ||
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT;
const configProjectId = typeof firebaseConfig.projectId === "string" ? firebaseConfig.projectId : undefined;
const targetProjectId = envProjectId || configProjectId || PRODUCTION_FIRESTORE_PROJECT_ID;

try {
  if (admin.apps.length > 0) {
    const existingApp = admin.app();
    safeLogger.info(
      `[Firebase Admin] 🔐 Admin SDK Initialized for Project: [${existingApp.options.projectId || targetProjectId || "default"}]`
    );
  } else {
    const runtimeProjectId = targetProjectId;
    if (!runtimeProjectId) {
      safeLogger.warn(
        "[Firebase Admin] ⚠️ runtimeProjectId is undefined. Provide FIREBASE_PROJECT_ID in environment."
      );
    }
    safeLogger.info(
      `[Firebase Admin] 🔐 Admin SDK Initialized for Project: [${runtimeProjectId || "default"}]`
    );

    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      logDev("[Firebase Admin] 🔐 Initializing using explicit Service Account credentials.");
      let serviceAccount: admin.ServiceAccount | undefined;
      try {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        safeLogger.error("[Firebase Admin] ❌ FIREBASE_SERVICE_ACCOUNT_KEY contains invalid JSON", { err: message });
        firebaseInitState = FirebaseInitState.FAILED;
        firebaseInitError = `Invalid FIREBASE_SERVICE_ACCOUNT_KEY: ${message}`;
      }

      if (serviceAccount) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: runtimeProjectId,
        });
      } else if (firebaseInitState !== FirebaseInitState.FAILED) {
        admin.initializeApp({ projectId: runtimeProjectId });
      }
    } else {
      admin.initializeApp({
        projectId: runtimeProjectId,
      });
    }
  }
} catch (e: unknown) {
  const message = e instanceof Error ? e.message : String(e);
  safeLogger.error("[Firebase Admin] ❌ Initialization failed", { err: message });
  firebaseInitState = FirebaseInitState.FAILED;
  firebaseInitError = message;
}

export let db: admin.firestore.Firestore;
const setupFirestore = () => {
  if (firebaseInitState === FirebaseInitState.FAILED) {
    safeLogger.warn("[Firestore Core] ⚠️ Skipping Firestore setup because Firebase Admin SDK initialization failed.");
    return;
  }

  try {
    const adminApp = admin.app();
    const isProduction = process.env.NODE_ENV === "production" && !process.env.VITEST;
    const explicitDatabaseId = process.env.FIREBASE_DATABASE_ID?.trim() || process.env.VITE_FIREBASE_DATABASE_ID?.trim();

    if (isProduction && !explicitDatabaseId && !isAiStudioSharedPreview) {
      const errMsg =
        "FIREBASE_DATABASE_ID must be explicitly configured in production to prevent silent database mismatch.";
      safeLogger.error(`[Firestore Core] ❌ ${errMsg}`);
      firebaseInitState = FirebaseInitState.FAILED;
      firebaseInitError = errMsg;
      process.exit(1);
    }
    if (isProduction && !explicitDatabaseId && isAiStudioSharedPreview) {
      safeLogger.warn("[Firestore Core] ⚠️ FIREBASE_DATABASE_ID absent on AI Studio preview; using config/firestore-databases.json.");
    }

    const isTestEnv = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
    const isTestOrEmulator = isTestEnv || Boolean(process.env.FIRESTORE_EMULATOR_HOST);
    const effectiveProjectId = adminApp.options.projectId || targetProjectId;
    const effectiveDatabaseId =
      explicitDatabaseId ||
      (typeof firebaseConfig.firestoreDatabaseId === "string" ? firebaseConfig.firestoreDatabaseId : undefined) ||
      (isTestEnv ? TEST_FIRESTORE_DATABASE_ID : PRODUCTION_FIRESTORE_DATABASE_ID);

    try {
      const target = validateFirestoreProjectDatabasePair(effectiveProjectId, effectiveDatabaseId, {
        isTestOrEmulator,
      });
      logDev(`[Firestore Core] 📂 Validated [${target.environment}] Project: [${target.projectId}] DB: [${target.databaseId}]`);
    } catch (pairErr: unknown) {
      const pairMsg = pairErr instanceof Error ? pairErr.message : String(pairErr);
      safeLogger.error(`[Firestore Core] ❌ ${pairMsg}`);
      firebaseInitState = FirebaseInitState.FAILED;
      firebaseInitError = pairMsg;
      if (isProduction) {
        process.exit(1);
      }
      return;
    }

    // Attempt with named database if provided and not "(default)"
    if (effectiveDatabaseId && effectiveDatabaseId !== "(default)") {
      logDev(`[Firestore Core] 🔗 Database ID specified: [${effectiveDatabaseId}]`);
      try {
        const testDb = getFirestore(adminApp, effectiveDatabaseId);
        db = testDb;
        safeLogger.info(`[Firestore Core] 🟢 Connected and mapped Named Database: [${effectiveDatabaseId}]`);
      } catch (dbErr: unknown) {
        const dbMsg = dbErr instanceof Error ? dbErr.message : String(dbErr);
        if (isProduction) {
          safeLogger.error("[Firestore Core] ❌ Named DB mapping failed in production (fail-closed)", {
            databaseId: effectiveDatabaseId,
            err: dbMsg,
          });
          firebaseInitState = FirebaseInitState.FAILED;
          firebaseInitError = dbMsg;
          process.exit(1);
        }
        safeLogger.warn("[Firestore Core] ⚠️ Named DB mapping failed, falling back to default", { err: dbMsg });
        db = adminApp.firestore();
      }
    } else {
      db = adminApp.firestore();
      safeLogger.info("[Firestore Core] 🟢 Connected and mapped Named Database: [(default)]");
    }

    const preferRest = resolveFirestorePreferRest(isTestOrEmulator);
    firestoreTransportMode = preferRest ? "rest" : "grpc";
    try {
      db.settings({ ignoreUndefinedProperties: true, preferRest });
      if (!isTestOrEmulator) { initFirestoreWireMonitor(); safeLogger.info(`[Firestore Core] Transport mode active: [${firestoreTransportMode}]`); }
    } catch (settingsErr: unknown) {
      safeLogger.warn("[Firestore Core] ⚠️ db.settings() skipped (already locked)", { err: settingsErr instanceof Error ? settingsErr.message : String(settingsErr) });
    }
    firebaseInitState = FirebaseInitState.READY;
    firebaseInitError = null;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    safeLogger.error("[Firestore Core] ❌ Critical mapping failure", { err: message });
    firebaseInitState = FirebaseInitState.FAILED;
    firebaseInitError = message;
  }
};

/** Verifies Firestore connectivity with an application-level deadline safeguard (SDK lacks per-query AbortSignal). */
export const verifyAndFixDb = async (timeoutMs = 6000): Promise<void> => {
  if (!db || firebaseInitState !== FirebaseInitState.READY) {
    throw new Error(`Firestore Admin SDK DB is not ready (State: ${firebaseInitState}). Error: ${firebaseInitError || "none"}`);
  }
  
  let timer: NodeJS.Timeout | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`[Firestore Core] Verification ping exceeded deadline of ${timeoutMs}ms`)), timeoutMs);
  });

  try {
    const readPromise = db.collection("products").limit(1).get();
    await Promise.race([readPromise, timeoutPromise]);
    logDev("Firestore: Connection verified.");
  } finally {
    if (timer) clearTimeout(timer);
  }

  // Migrations: strictly decoupled from standard web startup
  if (process.env.RUN_MIGRATIONS === "true") {
    try {
      logDev("Triggering category migration dynamically...");
      const { migrateCategories } = await import("../../scripts/migrate-categories");
      await migrateCategories(db);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      safeLogger.error("Failed to run dynamic migration 'migrate-categories'", { err: message });
    }
  }
};

setupFirestore();
logDev("================================================================================");

export { admin };
