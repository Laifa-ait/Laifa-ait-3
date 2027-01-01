import { Router, Response } from "express";
import { authenticateToken, authorizeSeller, AuthenticatedRequest } from "../../../middlewares/auth";
import { validateParams, validateRequest } from "../../../middlewares/validation";
import { redactStorePasswordHashForSeller } from "../../../security/studioCyberSecurity";
import { StorePageService } from "../services/storePage.service";
import {
  studioV4CheckpointSchema,
  studioV4CreatePageSchema,
  studioV4PageIdParamSchema,
  studioV4PublishPageSchema,
  studioV4RollbackPageSchema,
  studioV4SaveDraftSchema,
} from "../validators/studioV4.schema";
import { sendStudioV4Error } from "./studioV4Error";
import sellerStudioV4AssetsRouter from "./SellerStudioV4AssetsController";
import type { StoreConfig } from "../customPage.types";

const router = Router();
router.use(sellerStudioV4AssetsRouter);

async function ensurePaidStudioAccess(
  req: AuthenticatedRequest,
  res: Response,
  sellerId: string,
  actionMessage: string
): Promise<boolean> {
  const role = req.user?.role;
  if (role === "admin" || role === "superadmin") return true;
  const { getSellerSubscriptionStatus } = await import("../services/sellerSubscription.service");
  const statusSummary = await getSellerSubscriptionStatus(sellerId);
  if (!statusSummary.hasActiveSubscription) {
    res.status(403).json({
      success: false,
      error: actionMessage,
      code: "SUBSCRIPTION_REQUIRED",
    });
    return false;
  }
  return true;
}

router.get("/api/v1/seller/studio/bootstrap", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.uid;
    if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
    const data = await StorePageService.bootstrapStudioV4(sellerId);
    const safeStoreConfig =
      "sellerId" in data.storeConfig
        ? redactStorePasswordHashForSeller(data.storeConfig as unknown as StoreConfig)
        : data.storeConfig;
    return res.json({
      success: true,
      data: { ...data, storeConfig: safeStoreConfig },
    });
  } catch (error: unknown) {
    return sendStudioV4Error(res, "GET /bootstrap", error, "Erreur lors du chargement du Studio V4.", 500);
  }
});

router.get("/api/v1/seller/studio/pages", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.uid;
    if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
    const pages = await StorePageService.listPages(sellerId);
    return res.json({ success: true, data: pages });
  } catch (error: unknown) {
    return sendStudioV4Error(res, "GET /pages", error, "Erreur lors du chargement des pages.", 500);
  }
});

router.post(
  "/api/v1/seller/studio/pages",
  authenticateToken,
  authorizeSeller,
  validateRequest(studioV4CreatePageSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const bundle = await StorePageService.createPage(sellerId, req.body);
      return res.status(201).json({ success: true, data: bundle });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "POST /pages", error, "Erreur lors de la création de la page.");
    }
  }
);

router.get(
  "/api/v1/seller/studio/pages/:pageId",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4PageIdParamSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const bundle = await StorePageService.getPageBundle(sellerId, req.params.pageId);
      return res.json({ success: true, data: bundle });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "GET /pages/:pageId", error, "Erreur lors du chargement de la page.");
    }
  }
);

router.put(
  "/api/v1/seller/studio/pages/:pageId/draft",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4PageIdParamSchema),
  validateRequest(studioV4SaveDraftSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const saved = await StorePageService.savePageDraft(
        sellerId,
        req.params.pageId,
        req.body.puckData,
        req.body.expectedRevision,
        Boolean(req.body.forceOverwrite)
      );
      return res.json({ success: true, data: saved });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "PUT /pages/:pageId/draft", error, "Erreur lors de la sauvegarde du brouillon.");
    }
  }
);

router.post(
  "/api/v1/seller/studio/pages/:pageId/checkpoint",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4PageIdParamSchema),
  validateRequest(studioV4CheckpointSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const entry = await StorePageService.saveCheckpoint(
        sellerId,
        req.params.pageId,
        req.body.expectedRevision,
        req.body.label
      );
      return res.status(201).json({ success: true, data: entry });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "POST /pages/:pageId/checkpoint", error, "Erreur lors de la sauvegarde du checkpoint.");
    }
  }
);

router.post(
  "/api/v1/seller/studio/pages/:pageId/publish",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4PageIdParamSchema),
  validateRequest(studioV4PublishPageSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const allowed = await ensurePaidStudioAccess(
        req,
        res,
        sellerId,
        "Un abonnement Studio (mensuel ou annuel) est requis pour finaliser et publier votre page."
      );
      if (!allowed) return;
      const result = await StorePageService.publishPage(
        sellerId,
        req.params.pageId,
        req.body.expectedRevision,
        req.body.changeSummary
      );
      return res.json({ success: true, data: result });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "POST /pages/:pageId/publish", error, "Erreur lors de la publication de la page.");
    }
  }
);

router.post(
  "/api/v1/seller/studio/pages/:pageId/rollback",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4PageIdParamSchema),
  validateRequest(studioV4RollbackPageSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const allowed = await ensurePaidStudioAccess(
        req,
        res,
        sellerId,
        "Un abonnement Studio (mensuel ou annuel) est requis pour restaurer une version publiée."
      );
      if (!allowed) return;
      const restored = await StorePageService.rollbackPage(
        sellerId,
        req.params.pageId,
        req.body.historyId,
        req.body.expectedRevision
      );
      return res.json({ success: true, data: restored });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "POST /pages/:pageId/rollback", error, "Erreur lors de la restauration de la page.");
    }
  }
);

export default router;
