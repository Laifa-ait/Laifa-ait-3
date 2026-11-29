import { Request, Response, NextFunction } from "express";
import { admin } from "../config/firebase-admin";
import { safeLogger } from "../utils/logger";

const APP_CHECK_BYPASS_PATHS = new Set<string>([
  "/healthz",
  "/readyz",
  "/health",
  "/api/v1/health",
  "/api/v1/csp-report",
  "/csp-report",
]);

export interface AppCheckMiddlewareOptions {
  enforce?: boolean;
  monitor?: boolean;
  verifyToken?: (token: string) => Promise<{ appId: string; token: Record<string, unknown> }>;
}

function isBypassedPath(req: Request): boolean {
  const path = (req.path || "").toLowerCase();
  const original = (req.originalUrl || "").split("?")[0].toLowerCase();
  return APP_CHECK_BYPASS_PATHS.has(path) || APP_CHECK_BYPASS_PATHS.has(original);
}

function readEnvFlag(name: string): boolean {
  return process.env[name] === "true";
}

export function createAppCheckMiddleware(options?: AppCheckMiddlewareOptions) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const enforce = options?.enforce ?? readEnvFlag("APP_CHECK_ENFORCE");
    const monitor = options?.monitor ?? readEnvFlag("APP_CHECK_MONITOR");

    if (!enforce && !monitor) {
      next();
      return;
    }

    if (isBypassedPath(req)) {
      next();
      return;
    }

    const rawHeader = req.header("X-Firebase-AppCheck") || req.header("x-firebase-appcheck");
    const token = typeof rawHeader === "string" ? rawHeader.trim() : "";

    if (!token) {
      safeLogger.warn("[Olmart AppCheck] ⚠️ Missing X-Firebase-AppCheck header", {
        mode: enforce ? "enforce" : "monitor",
        method: req.method,
        path: req.originalUrl || req.path,
        ip: req.ip,
      });
      if (enforce) {
        res.status(401).json({
          success: false,
          error: "Jeton de vérification d'application manquant ou invalide.",
        });
        return;
      }
      next();
      return;
    }

    try {
      const verifier =
        options?.verifyToken ??
        (async (t: string) => {
          const decoded = await admin.appCheck().verifyToken(t);
          return {
            appId: decoded.appId,
            token: decoded.token as unknown as Record<string, unknown>,
          };
        });

      const verified = await verifier(token);
      (req as Request & { appCheck?: { appId: string } }).appCheck = { appId: verified.appId };
      next();
    } catch (err: unknown) {
      safeLogger.warn("[Olmart AppCheck] ⚠️ Invalid Firebase App Check token", {
        mode: enforce ? "enforce" : "monitor",
        method: req.method,
        path: req.originalUrl || req.path,
        ip: req.ip,
        err: err instanceof Error ? err.message : String(err),
      });
      if (enforce) {
        res.status(401).json({
          success: false,
          error: "Jeton de vérification d'application manquant ou invalide.",
        });
        return;
      }
      next();
    }
  };
}

export const appCheckMiddleware = createAppCheckMiddleware();
