import { Response, Router } from "express";
import { authenticateToken, authorizeAdmin, require2FA, AuthenticatedRequest } from "../../../middlewares/auth";
import { ProductApprovalSchema } from "../../../validators/adminValidators";
import { AdminProductService } from "../services/adminProduct.service";
import { auditAndMigrateProductBase64Images } from "../../product/productBase64Migration.service";
import { safeLogger } from "../../../utils/logger";

const router = Router();

// Tags management
router.get("/tags", authenticateToken, authorizeAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const tags = await AdminProductService.listTags();
    res.json({ success: true, tags });
  } catch (error: unknown) {
    safeLogger.error("Error listing tags", { err: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: "Erreur serveur lors de la récupération des tags" });
  }
});

router.post("/tags", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, slug } = req.body;
    if (!name || !slug) return res.status(400).json({ error: "Name and slug required" });
    const tag = await AdminProductService.createTag({ name, slug });
    res.json({ success: true, tag });
  } catch (error: unknown) {
    safeLogger.error("Error creating tag", { err: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: "Erreur serveur lors de la création du tag" });
  }
});

router.delete("/tags/:id", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await AdminProductService.deleteTag(req.params.id);
    res.json({ success: true });
  } catch (error: unknown) {
    safeLogger.error("Error deleting tag", { tagId: req.params.id, err: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: "Erreur serveur lors de la suppression du tag" });
  }
});

// ADMIN ONLY: List Products for Moderation
router.get("/admin/products", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = (req.query.status as "pending" | "active" | "rejected" | "pending_deletion") || "pending";
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
    const startAfter = req.query.startAfter as string | undefined;
    const category = req.query.category as string | undefined;

    const result = await AdminProductService.listProducts({
      status,
      limit,
      startAfter,
      category,
    });
    res.json(result);
  } catch (err: unknown) {
    safeLogger.error("Error listing products for moderation", { err: err instanceof Error ? err.message : String(err) });
    res.status(500).json({ error: "Erreur serveur lors de la récupération des produits" });
  }
});

// Recalculate Product Quality Scores
router.post("/admin/products/recalculate-scores", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const adminId = req.user?.uid || "";
    const result = await AdminProductService.recalculateProductScores({ adminId });
    res.json({ success: true, count: result.count });
  } catch (error: unknown) {
    safeLogger.error("Error recalculating quality scores", { err: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: "Erreur serveur lors du recalcul des scores" });
  }
});

// ADMIN ONLY: Read-only audit of legacy Base64 images in products collection
router.get("/admin/products/base64-audit", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawLimit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : 200;
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 1000) : 200;
    const productId = typeof req.query.productId === "string" && req.query.productId.trim() ? req.query.productId.trim() : undefined;

    const report = await auditAndMigrateProductBase64Images({
      dryRun: true,
      limit,
      productId,
      adminId: req.user?.uid || "admin",
    });
    res.json({ success: true, data: report });
  } catch (error: unknown) {
    safeLogger.error("Error auditing product Base64 images", { err: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: "Erreur serveur lors de l'audit des images Base64." });
  }
});

// ADMIN ONLY (2FA): Migrate legacy Base64 product images from Firestore to Firebase Storage
router.post("/admin/products/migrate-base64-images", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = (req.body || {}) as { dryRun?: unknown; limit?: unknown; productId?: unknown };
    const dryRun = body.dryRun === true;
    const parsedLimit = typeof body.limit === "number" ? Math.trunc(body.limit) : 200;
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 1000) : 200;
    const productId = typeof body.productId === "string" && body.productId.trim() ? body.productId.trim() : undefined;

    const report = await auditAndMigrateProductBase64Images({
      dryRun,
      limit,
      productId,
      adminId: req.user?.uid || "admin",
    });
    res.json({ success: true, data: report });
  } catch (error: unknown) {
    safeLogger.error("Error migrating product Base64 images", { err: error instanceof Error ? error.message : String(error) });
    res.status(500).json({ error: "Erreur serveur lors de la migration des images Base64." });
  }
});

// ADMIN ONLY: Approve Product
router.post("/admin/products/:id/approve", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = ProductApprovalSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const productId = req.params.id;
  const adminId = req.user?.uid || "";

  try {
    const result = await AdminProductService.approveProduct({ productId, adminId });
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === "Produit non trouvé") {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    if (message.startsWith("Validation impossible")) {
      return res.status(400).json({ error: message });
    }
    safeLogger.error("Error approving product", { productId, err: message });
    res.status(500).json({ error: "Erreur serveur lors de l'approbation du produit" });
  }
});

// ADMIN ONLY: Reject Product
router.post("/admin/products/:id/reject", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  let rejectionReasons: string[] = [];
  let comment: string | undefined = undefined;

  if (Array.isArray(req.body.rejectionReasons) && req.body.rejectionReasons.length > 0) {
    rejectionReasons = req.body.rejectionReasons;
    comment = req.body.comment;
  } else if (typeof req.body.reason === "string" && req.body.reason.trim().length > 0) {
    rejectionReasons = [req.body.reason.trim()];
    comment = req.body.comment || req.body.reason.trim();
  } else {
    return res.status(400).json({ error: "Au moins une raison de rejet est requise" });
  }

  const productId = req.params.id;
  const adminId = req.user?.uid || "";

  try {
    const result = await AdminProductService.rejectProduct({
      productId,
      adminId,
      rejectionReasons,
      comment,
    });
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === "Produit non trouvé") {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    safeLogger.error("Error rejecting product", { productId, err: message });
    res.status(500).json({ error: "Erreur serveur lors du rejet du produit" });
  }
});

// ADMIN ONLY: Soft Delete Product
router.post("/admin/products/:id/delete", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  const productId = req.params.id;
  const adminId = req.user?.uid || "";

  try {
    const result = await AdminProductService.deleteProduct({ productId, adminId });
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === "Produit non trouvé") {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    safeLogger.error("Error deleting product", { productId, err: message });
    res.status(500).json({ error: "Erreur serveur lors de la suppression du produit" });
  }
});

// ADMIN ONLY: Deny Delete Request (Restore/Keep Product Active)
router.post("/admin/products/:id/deny-delete", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  const productId = req.params.id;
  const adminId = req.user?.uid || "";

  try {
    const result = await AdminProductService.denyDeleteProduct({ productId, adminId });
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === "Produit non trouvé") {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    safeLogger.error("Error denying product deletion", { productId, err: message });
    res.status(500).json({ error: "Erreur serveur lors de la restauration du produit" });
  }
});

export default router;
