import { Router, Request, Response } from "express";
import { admin, db, isFirebaseReady, getFirebaseInitState, getFirebaseInitError, FirebaseInitState } from "../../config/firebase-admin";
import { isFrontendReady } from "../../services/ViteStaticService";
import { verifyAndHealAllServices, getLastSelfHealReport } from "../../services/ServiceAutoHealer";
import { authenticateToken, authorizeAdmin, require2FA, AuthenticatedRequest } from "../../middlewares/auth";
import { strictLimiter } from "../../middlewares/rateLimiters";
import { safeLogger } from "../../utils/logger";

const router = Router();

/**
 * Liveness probe
 * Pure lightweight check to verify that the Node.js process is responsive.
 * Does NOT query external services or databases.
 */
router.get(
  ["/api/v1/health/live", "/health/live", "/livez"],
  (_req: Request, res: Response) => {
    res.status(200).json({ status: "alive", timestamp: new Date().toISOString() });
  }
);

/**
 * Internal helper to check readiness of critical dependencies
 * (Firestore connection & frontend static build in production).
 *
 * Enforces that if Firebase Admin SDK initialization failed or Firestore ping fails,
 * the probe returns unavailable / degraded (503).
 */
let lastReadinessPing: { status: string; checkedAt: number } | null = null;
const READINESS_PING_CACHE_TTL_MS = 60 * 1000;

async function checkReadiness(): Promise<{
  ready: boolean;
  firebase: string;
  firestoreCheck: "live" | "skipped";
  frontend?: string;
}> {
  const firebaseState = getFirebaseInitState();
  if (firebaseState === FirebaseInitState.FAILED || !isFirebaseReady()) {
    safeLogger.warn("[Readiness Probe] ⚠️ Firebase Admin SDK is not ready or failed to initialize", {
      state: firebaseState,
      error: getFirebaseInitError(),
    });
    return { ready: false, firebase: "unavailable", firestoreCheck: "skipped" };
  }

  const isFirebaseInit = !!(admin && admin.apps && admin.apps.length > 0 && db);
  if (!isFirebaseInit) {
    return { ready: false, firebase: "unavailable", firestoreCheck: "skipped" };
  }

  // Lightweight Firestore ping with 3-second cold-start resilient timeout & 60s TTL cache.
  // Always runs in production (ADC, explicit service account key, or emulator) so /health/ready never reports a false "ok".
  let firebaseStatus = "ok";
  const isProd = process.env.NODE_ENV === "production";
  const isTestRuntime = Boolean(process.env.VITEST) || process.env.NODE_ENV === "test";
  const isMockedCollection = typeof (db?.collection as { mock?: unknown })?.mock !== "undefined";
  const hasExplicitAdminCreds = Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIRESTORE_EMULATOR_HOST
  );
  const shouldPingFirestore =
    isMockedCollection ||
    (!isTestRuntime && (isProd || hasExplicitAdminCreds));

  if (shouldPingFirestore) {
    if (
      !isMockedCollection &&
      lastReadinessPing &&
      Date.now() - lastReadinessPing.checkedAt < READINESS_PING_CACHE_TTL_MS
    ) {
      firebaseStatus = lastReadinessPing.status;
    } else {
      try {
        let pingTimer: NodeJS.Timeout | null = null;
        const timeoutPromise = new Promise((_, reject) => {
          pingTimer = setTimeout(() => reject(new Error("Firestore timeout")), 3000);
        });
        try {
          await Promise.race([
            db.collection("_health").doc("probe").get(),
            timeoutPromise
          ]);
        } finally {
          if (pingTimer) clearTimeout(pingTimer);
        }
      } catch (pingErr: unknown) {
        const errMsg = pingErr instanceof Error ? pingErr.message : String(pingErr);
        safeLogger.warn("[Readiness Probe] ⚠️ Firestore ping failed", { err: errMsg });
        firebaseStatus = "unreachable";
      }
      if (!isMockedCollection) {
        lastReadinessPing = { status: firebaseStatus, checkedAt: Date.now() };
      }
    }
  }

  const frontendStatus = isProd ? (isFrontendReady() ? "ok" : "unavailable") : "ok";

  const ready = firebaseStatus === "ok" && frontendStatus === "ok";
  return {
    ready,
    firebase: firebaseStatus,
    firestoreCheck: shouldPingFirestore ? "live" : "skipped",
    frontend: isProd ? frontendStatus : undefined,
  };
}

/**
 * Readiness probe
 * Verifies that critical dependencies allow Olmart to receive traffic.
 * Returns HTTP 503 if dependencies or static assets are unavailable.
 */
router.get(["/api/health/ready", "/api/v1/health/ready", "/health/ready", "/readyz"], async (_req: Request, res: Response) => {
  const { ready, firebase, firestoreCheck, frontend } = await checkReadiness();
  const statusCode = ready ? 200 : 503;
  const body: Record<string, unknown> = {
    status: ready ? "ready" : "degraded",
    firebase,
    firestoreCheck,
    commit: process.env.DEPLOYED_COMMIT_SHA || "unknown",
    timestamp: new Date().toISOString(),
  };
  if (frontend !== undefined) {
    body.frontend = frontend;
  }
  return res.status(statusCode).json(body);
});

/**
 * Autonomous Service Diagnostic & Self-Healing Endpoint (v1)
 */
router.get("/api/v1/health/services", async (req: AuthenticatedRequest, res: Response) => {
  if (process.env.NODE_ENV === "production") {
    let authPassed = false;
    await authenticateToken(req, res, () => {
      authorizeAdmin(req, res, () => {
        authPassed = true;
      });
    });
    if (!authPassed) return;
  }
  const report = getLastSelfHealReport() ?? (await verifyAndHealAllServices());
  return res.status(200).json({ success: true, data: report });
});

router.post(
  "/api/v1/health/self-heal",
  strictLimiter,
  authenticateToken,
  authorizeAdmin,
  require2FA,
  async (_req: Request, res: Response) => {
    const report = await verifyAndHealAllServices();
    return res.status(200).json({ success: true, data: report });
  }
);

/**
 * Standard Health check
 * Provides overall status without revealing internal sensitive details.
 * Always returns HTTP 200 for Cloud Run container ingress probes.
 */
router.get(["/api/health", "/api/v1/health", "/health", "/healthz"], async (_req: Request, res: Response) => {
  const { ready, firebase, firestoreCheck, frontend } = await checkReadiness();
  const isProd = process.env.NODE_ENV === "production";
  const body: Record<string, unknown> = {
    status: ready ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    firebase,
    firestoreCheck,
  };
  if (!isProd) {
    const mem = process.memoryUsage();
    body.pid = process.pid;
    body.uptime = Math.floor(process.uptime());
    body.memory = {
      rssMb: Math.round(mem.rss / 1024 / 1024),
      heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
      heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
    };
  }
  if (frontend !== undefined) {
    body.frontend = frontend;
  }
  return res.status(200).json(body);
});

export default router;
