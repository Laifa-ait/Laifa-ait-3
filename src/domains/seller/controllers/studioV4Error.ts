import type { Response } from "express";
import { FirestoreTimeoutError } from "../../../utils/firestoreDeadline";
import { safeLogger } from "../../../utils/logger";

const QUOTA_EXCEEDED_USER_MSG =
  "Quota d'écriture Firebase atteint temporairement. Vos modifications restent sauvegardées localement dans votre navigateur.";
const TIMEOUT_USER_MSG =
  "Le serveur de base de données met trop de temps à répondre. Veuillez réessayer dans un instant.";

function isQuotaError(error: unknown, message: string): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    code === 8 ||
    code === "resource-exhausted" ||
    /RESOURCE_EXHAUSTED|Quota limit exceeded|Quota exceeded/i.test(message)
  );
}

function isTimeoutError(error: unknown, message: string): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    error instanceof FirestoreTimeoutError ||
    code === 4 ||
    code === "deadline-exceeded" ||
    code === "FIRESTORE_TIMEOUT" ||
    /DEADLINE_EXCEEDED|Délai dépassé/i.test(message)
  );
}

function parseServerRevision(msg: string): number | undefined {
  const match = msg.match(/(?:serveur\s+rév\.|rév\.\s+serveur)\s*#(\d+)/i);
  if (!match) return undefined;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function sendStudioV4Error(
  res: Response,
  routeLabel: string,
  error: unknown,
  fallbackMsg: string,
  defaultStatus = 400
): Response {
  const msg = error instanceof Error ? error.message : fallbackMsg;
  if (isTimeoutError(error, msg)) {
    safeLogger.warn(`[SellerStudioV4Controller] ${routeLabel} Firestore timeout (504)`, { error: msg });
    return res.status(504).json({ error: TIMEOUT_USER_MSG, code: "FIRESTORE_TIMEOUT" });
  }
  if (isQuotaError(error, msg)) {
    safeLogger.warn(`[SellerStudioV4Controller] ${routeLabel} Firestore quota exceeded (429)`);
    return res.status(429).json({ error: QUOTA_EXCEEDED_USER_MSG, code: "QUOTA_EXCEEDED" });
  }
  if (msg.includes("REVISION_REQUIRED")) {
    safeLogger.warn(`[SellerStudioV4Controller] ${routeLabel} missing revision (400)`, { error: msg });
    return res.status(400).json({ error: msg, code: "REVISION_REQUIRED" });
  }
  if (
    msg.includes("CONFLICT_NEWER_VERSION") ||
    msg.includes("Conflit de révision") ||
    msg.includes("déjà utilisé")
  ) {
    const serverRevision = parseServerRevision(msg);
    const code = msg.includes("déjà utilisé") ? "CONFLICT_SLUG_TAKEN" : "CONFLICT_NEWER_VERSION";
    safeLogger.warn(`[SellerStudioV4Controller] ${routeLabel} conflict (409)`, {
      error: msg,
      code,
      ...(serverRevision !== undefined ? { serverRevision } : {}),
    });
    return res.status(409).json({
      error: msg,
      code,
      ...(serverRevision !== undefined ? { serverRevision } : {}),
    });
  }
  if (msg.includes("Violation d'accès")) {
    safeLogger.warn(`[SellerStudioV4Controller] ${routeLabel} forbidden (403)`, { error: msg });
    return res.status(403).json({ error: msg });
  }
  if (msg.includes("introuvable")) {
    return res.status(404).json({ error: msg });
  }
  safeLogger.error(`[SellerStudioV4Controller] ${routeLabel} error`, { error: msg });
  return res.status(defaultStatus).json({ error: defaultStatus === 500 ? fallbackMsg : msg });
}
