import { Router, Response } from "express";
import { authenticateToken, authorizeSeller, AuthenticatedRequest } from "../../../middlewares/auth";
import { validateRequest } from "../../../middlewares/validation";
import { StoreLayoutService } from "../services/storeLayout.service";
import {
  storeConfigSchema,
  saveDraftLayoutSchema,
  publishLayoutSchema,
  rollbackLayoutSchema,
} from "../validators/storeLayout.schema";
import { safeLogger } from "../../../utils/logger";
import { isSafeStudioUrl, redactStorePasswordHashForSeller, sanitizeStudioPayloadDeep } from "../../../security/studioCyberSecurity";
import { isOversizedInlineDataUri, OVERSIZED_INLINE_MEDIA_ERROR_MSG } from "../../../security/studioInlineMediaGuard";
import { FirestoreTimeoutError } from "../../../utils/firestoreDeadline";

const router = Router();

const QUOTA_EXCEEDED_USER_MSG =
  "Quota d'écriture Firebase atteint temporairement. Vos modifications restent sauvegardées localement dans votre navigateur.";
const TIMEOUT_USER_MSG =
  "Le serveur de base de données met trop de temps à répondre. Veuillez réessayer dans un instant.";

function isFirestoreQuotaError(error: unknown, message: string): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    code === 8 ||
    code === "resource-exhausted" ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("Quota limit exceeded") ||
    message.includes("Quota exceeded")
  );
}

function isFirestoreTimeoutError(error: unknown, message: string): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    error instanceof FirestoreTimeoutError ||
    code === 4 ||
    code === "deadline-exceeded" ||
    code === "FIRESTORE_TIMEOUT" ||
    /DEADLINE_EXCEEDED|Délai dépassé/i.test(message)
  );
}

function parseServerRevisionFromMsg(msg: string): number | undefined {
  const match = msg.match(/(?:serveur\s+rév\.|rév\.\s+serveur)\s*#(\d+)/i);
  if (!match) return undefined;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function sendStudioError(res: Response, routeLabel: string, error: unknown, fallbackMsg: string, defaultStatus = 400): Response {
  const msg = error instanceof Error ? error.message : fallbackMsg;
  if (isFirestoreTimeoutError(error, msg)) {
    safeLogger.warn(`[SellerStudioController] ${routeLabel} Firestore timeout (504)`, { error: msg });
    return res.status(504).json({ error: TIMEOUT_USER_MSG, code: "FIRESTORE_TIMEOUT" });
  }
  if (isFirestoreQuotaError(error, msg)) {
    safeLogger.warn(`[SellerStudioController] ${routeLabel} Firestore quota exceeded (429)`);
    return res.status(429).json({ error: QUOTA_EXCEEDED_USER_MSG, code: "QUOTA_EXCEEDED" });
  }
  if (msg.includes("CONFLICT_NEWER_VERSION") || msg.includes("Conflit de révision") || msg.includes("Conflit de version") || msg.includes("déjà utilisé")) {
    const serverRevision = parseServerRevisionFromMsg(msg);
    safeLogger.warn(`[SellerStudioController] ${routeLabel} conflict (409)`, { error: msg, ...(serverRevision !== undefined ? { serverRevision } : {}) });
    return res.status(409).json({
      error: msg,
      code: msg.includes("déjà utilisé") ? "CONFLICT_SLUG_TAKEN" : "CONFLICT_NEWER_VERSION",
      ...(serverRevision !== undefined ? { serverRevision } : {}),
    });
  }
  safeLogger.error(`[SellerStudioController] ${routeLabel} error`, { error: msg });
  if (msg.includes("Violation d'accès")) {
    return res.status(403).json({ error: msg });
  }
  if (msg.includes("introuvable")) {
    return res.status(routeLabel.includes("rollback") ? 404 : 403).json({ error: msg });
  }
  return res.status(defaultStatus).json({ error: defaultStatus === 500 ? fallbackMsg : msg });
}

// GET /api/v1/seller/studio
router.get("/api/v1/seller/studio", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.uid;
    if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
    const data = await StoreLayoutService.getOrInitStudioData(sellerId);
    return res.json({
      success: true,
      data: { ...data, storeConfig: redactStorePasswordHashForSeller(data.storeConfig) },
    });
  } catch (error: unknown) {
    return sendStudioError(res, "GET /studio", error, "Erreur interne lors du chargement du Studio.", 500);
  }
});

// PUT /api/v1/seller/store/config
router.put(
  "/api/v1/seller/store/config",
  authenticateToken,
  authorizeSeller,
  validateRequest(storeConfigSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const updatedConfig = await StoreLayoutService.updateStoreConfig(sellerId, req.body);
      return res.json({ success: true, data: redactStorePasswordHashForSeller(updatedConfig) });
    } catch (error: unknown) {
      return sendStudioError(res, "PUT /store/config", error, "Erreur lors de la mise à jour de la boutique");
    }
  }
);

// PATCH /api/v1/seller/store/profile
router.patch(
  "/api/v1/seller/store/profile",
  authenticateToken,
  authorizeSeller,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });

      const cleanBody = sanitizeStudioPayloadDeep(req.body || {}) as Record<string, unknown>;
      const { shopName, shopDescription, wilaya, commune, logoUrl, bannerUrl, legalStatus, avgPreparationTime, returnPolicy } = cleanBody;

      if (typeof logoUrl === "string" && logoUrl.trim() && (!isSafeStudioUrl(logoUrl) || isOversizedInlineDataUri(logoUrl))) {
        return res.status(400).json({ error: isOversizedInlineDataUri(logoUrl) ? OVERSIZED_INLINE_MEDIA_ERROR_MSG : "L'URL du logo n'est pas sécurisée." });
      }
      if (typeof bannerUrl === "string" && bannerUrl.trim() && (!isSafeStudioUrl(bannerUrl) || isOversizedInlineDataUri(bannerUrl))) {
        return res.status(400).json({ error: isOversizedInlineDataUri(bannerUrl) ? OVERSIZED_INLINE_MEDIA_ERROR_MSG : "L'URL de la bannière n'est pas sécurisée." });
      }

      const updatedConfig = await StoreLayoutService.updateStoreConfig(sellerId, {
        ...(typeof shopName === "string" && shopName.trim() ? { shopName: shopName.trim().slice(0, 120) } : {}),
        ...(typeof shopDescription === "string" ? { shopDescription: shopDescription.slice(0, 1000) } : {}),
        ...(typeof wilaya === "string" ? { wilaya: wilaya.slice(0, 80) } : {}),
        ...(typeof commune === "string" ? { commune: commune.slice(0, 80) } : {}),
        ...(typeof logoUrl === "string" ? { logoUrl } : {}),
        ...(typeof bannerUrl === "string" ? { bannerUrl } : {}),
        ...(typeof legalStatus === "string" ? { legalStatus: legalStatus.slice(0, 100) } : {}),
        ...(typeof avgPreparationTime === "string" ? { avgPreparationTime: avgPreparationTime.slice(0, 80) } : {}),
        ...(typeof returnPolicy === "string" ? { returnPolicy: returnPolicy.slice(0, 3000) } : {}),
      });
      return res.json({ success: true, data: redactStorePasswordHashForSeller(updatedConfig) });
    } catch (error: unknown) {
      return sendStudioError(res, "PATCH /store/profile", error, "Erreur de mise à jour du profil boutique");
    }
  }
);

// PUT /api/v1/seller/studio/layout/draft
router.put(
  "/api/v1/seller/studio/layout/draft",
  authenticateToken,
  authorizeSeller,
  validateRequest(saveDraftLayoutSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });

      const savedDraft = await StoreLayoutService.saveDraftLayout(sellerId, req.body.sections, {
        puckData: req.body.puckData ?? undefined,
        puckSchemaVersion: req.body.puckSchemaVersion,
        expectedRevision: req.body.expectedRevision,
        expectedUpdatedAt: req.body.expectedUpdatedAt,
        forceOverwrite: req.body.forceOverwrite,
      });
      return res.json({ success: true, data: savedDraft });
    } catch (error: unknown) {
      return sendStudioError(res, "PUT /layout/draft", error, "Erreur lors de la sauvegarde du brouillon");
    }
  }
);

// POST /api/v1/seller/studio/layout/publish
router.post(
  "/api/v1/seller/studio/layout/publish",
  authenticateToken,
  authorizeSeller,
  validateRequest(publishLayoutSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });

      const role = req.user?.role;
      if (role !== "admin" && role !== "superadmin") {
        const { getSellerSubscriptionStatus } = await import("../services/sellerSubscription.service");
        const statusSummary = await getSellerSubscriptionStatus(sellerId);
        if (!statusSummary.hasActiveSubscription) {
          return res.status(403).json({
            success: false,
            error: "Un abonnement Studio (mensuel ou annuel) est requis pour finaliser et publier votre boutique.",
            code: "SUBSCRIPTION_REQUIRED",
          });
        }
      }

      const publishedLayout = await StoreLayoutService.publishLayout(
        sellerId,
        req.body.changeSummary,
        req.body.expectedRevision
      );
      return res.json({ success: true, data: publishedLayout });
    } catch (error: unknown) {
      return sendStudioError(res, "POST /layout/publish", error, "Erreur lors de la publication");
    }
  }
);

// POST /api/v1/seller/studio/layout/rollback
router.post(
  "/api/v1/seller/studio/layout/rollback",
  authenticateToken,
  authorizeSeller,
  validateRequest(rollbackLayoutSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });

      const role = req.user?.role;
      if (role !== "admin" && role !== "superadmin") {
        const { getSellerSubscriptionStatus } = await import("../services/sellerSubscription.service");
        const statusSummary = await getSellerSubscriptionStatus(sellerId);
        if (!statusSummary.hasActiveSubscription) {
          return res.status(403).json({
            success: false,
            error: "Un abonnement Studio (mensuel ou annuel) est requis pour restaurer une version publiée.",
            code: "SUBSCRIPTION_REQUIRED",
          });
        }
      }

      const restoredLayout = await StoreLayoutService.rollbackLayout(
        sellerId,
        req.body.versionNumber,
        req.body.expectedRevision
      );
      return res.json({ success: true, data: restoredLayout });
    } catch (error: unknown) {
      return sendStudioError(res, "POST /layout/rollback", error, "Erreur lors de la restauration");
    }
  }
);

export default router;
