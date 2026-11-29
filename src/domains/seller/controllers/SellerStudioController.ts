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
import { isSafeStudioUrl, sanitizeStudioPayloadDeep } from "../../../security/studioCyberSecurity";

const router = Router();

// GET /api/v1/seller/studio
router.get("/api/v1/seller/studio", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.uid;
    if (!sellerId) {
      return res.status(401).json({ error: "Non authentifié" });
    }

    const data = await StoreLayoutService.getOrInitStudioData(sellerId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Erreur interne lors du chargement du Studio";
    safeLogger.error("[SellerStudioController] GET /studio error", { error: msg });
    return res.status(500).json({ error: "Erreur interne lors du chargement du Studio." });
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
      if (!sellerId) {
        return res.status(401).json({ error: "Non authentifié" });
      }

      const updatedConfig = await StoreLayoutService.updateStoreConfig(sellerId, req.body);
      return res.json({ success: true, data: updatedConfig });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur lors de la mise à jour de la boutique";
      safeLogger.error("[SellerStudioController] PUT /store/config error", { error: msg });
      const statusCode = msg.includes("déjà utilisé") ? 409 : 400;
      return res.status(statusCode).json({ error: msg });
    }
  }
);

// PATCH /api/v1/seller/store/profile (Atomically updates store config, users, and publicProfiles via backend)
router.patch(
  "/api/v1/seller/store/profile",
  authenticateToken,
  authorizeSeller,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) {
        return res.status(401).json({ error: "Non authentifié" });
      }

      const cleanBody = sanitizeStudioPayloadDeep(req.body || {}) as Record<string, unknown>;
      const { shopName, shopDescription, wilaya, commune, logoUrl, bannerUrl, legalStatus, avgPreparationTime, returnPolicy } = cleanBody;

      if (typeof logoUrl === "string" && logoUrl.trim() && !isSafeStudioUrl(logoUrl)) {
        return res.status(400).json({ error: "L'URL du logo n'est pas sécurisée." });
      }
      if (typeof bannerUrl === "string" && bannerUrl.trim() && !isSafeStudioUrl(bannerUrl)) {
        return res.status(400).json({ error: "L'URL de la bannière n'est pas sécurisée." });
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

      return res.json({ success: true, data: updatedConfig });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur de mise à jour du profil boutique";
      safeLogger.error("[SellerStudioController] PATCH /store/profile error", { error: msg });
      return res.status(400).json({ error: msg });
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
      if (!sellerId) {
        return res.status(401).json({ error: "Non authentifié" });
      }

      const savedDraft = await StoreLayoutService.saveDraftLayout(
        sellerId,
        req.body.sections,
        {
          expectedRevision: req.body.expectedRevision,
          expectedUpdatedAt: req.body.expectedUpdatedAt,
          forceOverwrite: req.body.forceOverwrite,
        }
      );
      return res.json({ success: true, data: savedDraft });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur lors de la sauvegarde du brouillon";
      safeLogger.error("[SellerStudioController] PUT /layout/draft error", { error: msg });
      const statusCode = msg.includes("CONFLICT_NEWER_VERSION")
        ? 409
        : msg.includes("Violation d'accès") || msg.includes("introuvable")
        ? 403
        : 400;
      return res.status(statusCode).json({ error: msg });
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
      if (!sellerId) {
        return res.status(401).json({ error: "Non authentifié" });
      }

      const publishedLayout = await StoreLayoutService.publishLayout(
        sellerId,
        req.body.changeSummary,
        req.body.expectedRevision
      );
      return res.json({ success: true, data: publishedLayout });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur lors de la publication";
      safeLogger.error("[SellerStudioController] POST /layout/publish error", { error: msg });
      const statusCode =
        msg.includes("CONFLICT_NEWER_VERSION") || msg.includes("Conflit de révision")
          ? 409
          : msg.includes("Violation d'accès")
          ? 403
          : 400;
      return res.status(statusCode).json({ error: msg });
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
      if (!sellerId) {
        return res.status(401).json({ error: "Non authentifié" });
      }

      const restoredLayout = await StoreLayoutService.rollbackLayout(
        sellerId,
        req.body.versionNumber,
        req.body.expectedRevision
      );
      return res.json({ success: true, data: restoredLayout });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur lors de la restauration";
      safeLogger.error("[SellerStudioController] POST /layout/rollback error", { error: msg });
      const statusCode = msg.includes("introuvable")
        ? 404
        : msg.includes("CONFLICT_NEWER_VERSION") || msg.includes("Conflit de version")
        ? 409
        : msg.includes("Violation d'accès")
        ? 403
        : 400;
      return res.status(statusCode).json({ error: msg });
    }
  }
);

export default router;
