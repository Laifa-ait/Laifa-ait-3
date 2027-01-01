import { Router, Response } from "express";
import { authenticateToken, authorizeSeller, AuthenticatedRequest } from "../../../middlewares/auth";
import { validateParams, validateQuery, validateRequest } from "../../../middlewares/validation";
import { StoreSymbolService } from "../services/storeSymbol.service";
import { StoreMediaService } from "../services/storeMedia.service";
import {
  studioV4AssetIdParamSchema,
  studioV4MediaQuerySchema,
  studioV4RegisterMediaSchema,
  studioV4SaveSymbolSchema,
  studioV4SymbolIdParamSchema,
} from "../validators/studioV4.schema";
import { sendStudioV4Error } from "./studioV4Error";
import type { OlmartMediaFolder, OlmartSymbolId } from "../studioPageV4.types";

const router = Router();

router.get("/api/v1/seller/studio/symbols", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.uid;
    if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
    const symbols = await StoreSymbolService.listSymbols(sellerId);
    return res.json({ success: true, data: symbols });
  } catch (error: unknown) {
    return sendStudioV4Error(res, "GET /symbols", error, "Erreur lors du chargement des symboles.", 500);
  }
});

router.put(
  "/api/v1/seller/studio/symbols/:symbolId",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4SymbolIdParamSchema),
  validateRequest(studioV4SaveSymbolSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const saved = await StoreSymbolService.saveSymbol(sellerId, req.params.symbolId as OlmartSymbolId, req.body);
      return res.json({ success: true, data: saved });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "PUT /symbols/:symbolId", error, "Erreur lors de la sauvegarde du symbole.");
    }
  }
);

router.get(
  "/api/v1/seller/studio/media",
  authenticateToken,
  authorizeSeller,
  validateQuery(studioV4MediaQuerySchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const { cursor, folder, q, limit } = req.query as { cursor?: string; folder?: OlmartMediaFolder; q?: string; limit?: number };
      const result = await StoreMediaService.listMediaPaginated(sellerId, { cursor, folder, q, limit });
      return res.json({ success: true, data: result });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "GET /media", error, "Erreur lors du chargement de la médiathèque.", 500);
    }
  }
);

router.post(
  "/api/v1/seller/studio/media",
  authenticateToken,
  authorizeSeller,
  validateRequest(studioV4RegisterMediaSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const result = await StoreMediaService.registerMediaAsset(sellerId, req.body);
      return res.status(result.deduplicated ? 200 : 201).json({ success: true, data: result });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "POST /media", error, "Erreur lors de l'enregistrement du média.");
    }
  }
);

router.delete(
  "/api/v1/seller/studio/media/:assetId",
  authenticateToken,
  authorizeSeller,
  validateParams(studioV4AssetIdParamSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Non authentifié" });
      const result = await StoreMediaService.deleteMediaAsset(sellerId, req.params.assetId);
      return res.json({ success: true, data: result });
    } catch (error: unknown) {
      return sendStudioV4Error(res, "DELETE /media/:assetId", error, "Erreur lors de la suppression du média.");
    }
  }
);

export default router;
