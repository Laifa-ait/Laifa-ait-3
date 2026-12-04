import { Router, Response } from "express";
import { db, admin } from "../../../config/firebase-admin";
import { authenticateToken, authorizeSeller, AuthenticatedRequest } from "../../../middlewares/auth";
import { clearProductCatalogCache } from "../../product/controllers/productCatalog.controller";
import { clearProductStoreCache } from "../../product/controllers/productStore.controller";
import { clearProductSearchCache } from "../../../services/ProductSearchService";
import { validateProductMediaPayload } from "../../product/productMediaValidator";
import { safeLogger } from "../../../utils/logger";

const router = Router();

// POST duplicate seller product
router.post("/api/v1/seller/products/:id/duplicate", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: "Authentification requise" });
    }
    const uid = req.user.uid;
    const { id } = req.params;

    const docSnap = await db.collection("products").doc(id).get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    const data = docSnap.data();
    if (data?.sellerId !== uid && req.user.role !== "admin") {
      return res.status(403).json({ error: "Accès refusé : vous n'êtes pas propriétaire de ce produit" });
    }

    const rawData = (data || {}) as Record<string, unknown>;
    const restData: Record<string, unknown> = {};
    const excludedKeys = new Set(["id", "createdAt", "updatedAt"]);
    for (const [key, value] of Object.entries(rawData)) {
      if (!excludedKeys.has(key)) {
        restData[key] = value;
      }
    }

    const mediaCheck = validateProductMediaPayload(restData);
    if (!mediaCheck.isValid) {
      return res.status(400).json({
        error:
          "Duplication impossible : ce produit contient encore d'anciennes images Base64 à migrer vers Firebase Storage avant duplication.",
      });
    }
    const duplicateName = `${data?.name || data?.title || "Produit"} (Copie)`;
    const duplicatedData = {
      ...restData,
      sellerId: uid,
      name: duplicateName,
      title: duplicateName,
      status: "draft",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    const docRef = await db.collection("products").add(duplicatedData);
    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();
    return res.json({ id: docRef.id, success: true });
  } catch (error: unknown) {
    safeLogger.error("[SellerProductLifecycle] ❌ Erreur duplication produit", { err: error });
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// POST request deletion of seller product
router.post("/api/v1/seller/products/:id/request-deletion", authenticateToken, authorizeSeller, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({ error: "Authentification requise" });
    }
    const uid = req.user.uid;
    const { id } = req.params;

    const docSnap = await db.collection("products").doc(id).get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: "Produit non trouvé" });
    }
    const data = docSnap.data();
    if (data?.sellerId !== uid && req.user.role !== "admin") {
      return res.status(403).json({ error: "Accès refusé : vous n'êtes pas propriétaire de ce produit" });
    }

    await db.collection("products").doc(id).update({ status: "pending_deletion" });
    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();

    await db.collection("internal_notifications").add({
      type: "PRODUCT_DELETION_REQUEST",
      title: "Demande de suppression de produit",
      message: `Un vendeur demande la suppression de "${data?.name || id}".`,
      productId: id,
      sellerId: uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      read: false
    }).catch(() => null);

    return res.json({ success: true });
  } catch (error: unknown) {
    safeLogger.error("[SellerProductLifecycle] ❌ Erreur demande suppression produit", { err: error });
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

export default router;
