import { Router, Request, Response } from "express";
import { db } from "../../config/firebase-admin";
import { optionalAuthenticateToken, AuthenticatedRequest } from "../../middlewares/auth";
import { CouponService } from "./coupon.service";
import { analyticsRouter } from "./analytics.routes";
import { isPubliclyVisible } from "../product/product.status";
import { safeLogger } from "../../utils/logger";
import nodeCache from "node-cache";

const cache = new nodeCache({ stdTTL: 300, maxKeys: 1000, useClones: false });
const router = Router();

// Mount resilient named-DB analytics router (/api/v1/analytics/track & /api/v1/sponsorship/analytics/track)
router.use(analyticsRouter);

// GET campaign products
router.get("/api/v1/campaigns/:bannerId/products", async (req: Request, res: Response) => {
  try {
    const bannerId = req.params.bannerId;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 24));

    const cacheKey = `campaigns_products_${bannerId}`;
    const campaignData = cache.get(cacheKey) as { banner: Record<string, unknown>; products: Record<string, unknown>[] } | undefined;
    if (campaignData) {
      const totalProducts = campaignData.products.length;
      const startIndex = (page - 1) * limit;
      const endIndex = page * limit;
      const paginatedProducts = campaignData.products.slice(startIndex, endIndex);

      return res.json({
        banner: campaignData.banner,
        products: paginatedProducts,
        page,
        limit,
        total: totalProducts,
        hasMore: endIndex < totalProducts,
      });
    }

    const bannerSnap = await db.collection("banners").doc(bannerId).get();
    if (!bannerSnap.exists) {
      return res.status(404).json({ error: "Bannière introuvable" });
    }

    const bannerData = { id: bannerSnap.id, ...bannerSnap.data() } as Record<string, unknown>;
    if (bannerData.isActive === false) {
      return res.status(404).json({ error: "Bannière introuvable" });
    }
    const tagId = bannerData.tag_id as string | undefined;
    const featuredIds: string[] = Array.isArray(bannerData.featured_products)
      ? (bannerData.featured_products as string[]).slice(0, 50)
      : [];

    const productsMap = new Map<string, Record<string, unknown>>();

    if (featuredIds.length > 0) {
      for (let i = 0; i < featuredIds.length; i += 10) {
        const chunk = featuredIds.slice(i, i + 10);
        const chunkSnap = await db.collection("products").where("__name__", "in", chunk).get();
        chunkSnap.docs.forEach((doc) => {
          const prodData = { id: doc.id, ...doc.data(), isBannerFeatured: true } as Record<string, unknown>;
          if (isPubliclyVisible(prodData as { status?: string })) {
            productsMap.set(doc.id, prodData);
          }
        });
      }
    }

    if (tagId) {
      const tagSnap = await db.collection("tags").doc(tagId).get();
      if (tagSnap.exists) {
        const tagName = tagSnap.data()?.name;
        const prodSnap1 = await db.collection("products").where("tag_id", "==", tagId).limit(50).get();
        const prodSnap2 = await db.collection("products").where("tags", "array-contains", tagId).limit(50).get();
        const prodSnap3 = tagName
          ? await db.collection("products").where("tags", "array-contains", tagName).limit(50).get()
          : { docs: [] };

        [...prodSnap1.docs, ...prodSnap2.docs, ...prodSnap3.docs].forEach((doc) => {
          if (!productsMap.has(doc.id)) {
            const prodData = { id: doc.id, ...doc.data() } as Record<string, unknown>;
            if (isPubliclyVisible(prodData as { status?: string })) {
              productsMap.set(doc.id, prodData);
            }
          }
        });
      }
    }

    const finalProducts: Record<string, unknown>[] = [];
    featuredIds.forEach((id) => {
      const p = productsMap.get(id);
      if (p) {
        finalProducts.push(p);
        productsMap.delete(id);
      }
    });
    finalProducts.push(...Array.from(productsMap.values()));

    const responseData = { banner: bannerData, products: finalProducts };
    cache.set(cacheKey, responseData, 600);

    const totalProducts = finalProducts.length;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedProducts = finalProducts.slice(startIndex, endIndex);

    return res.json({
      banner: bannerData,
      products: paginatedProducts,
      page,
      limit,
      total: totalProducts,
      hasMore: endIndex < totalProducts,
    });
  } catch (error: unknown) {
    safeLogger.error("Campaign products fetch error", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Une erreur interne est survenue." });
  }
});

// POST validate coupon
router.post("/api/v1/checkout/validate-coupon", optionalAuthenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { code, items } = req.body;
    if (!code || typeof code !== "string" || !code.trim()) {
      return res.status(400).json({ error: "Code requis" });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Panier requis pour valider ce code promo." });
    }

    const upperCode = code.trim().toUpperCase();
    const qSnap = await db.collection("coupons").where("code", "==", upperCode).limit(10).get();
    
    const resolveResult = CouponService.resolveActiveCouponFromDocs(qSnap.docs);
    if (!resolveResult.couponDoc) {
      return res.status(400).json({ error: resolveResult.error || "Code promo ou coupon invalide." });
    }

    const couponDoc = resolveResult.couponDoc;
    const couponData = couponDoc.data() as Record<string, unknown>;
    const userId = req.user?.uid;
    const isGuest = !req.user;

    const reconstructed = await CouponService.reconstructVerifiedCartFromFirestore(items, db);
    if (!reconstructed.valid) {
      return res.status(400).json({ error: reconstructed.error || "Panier requis pour valider ce code promo." });
    }

    const validation = CouponService.validateCoupon({
      couponDocId: couponDoc.id,
      couponData,
      subtotal: reconstructed.serverSubtotal,
      userId,
      isGuest,
      items: reconstructed.verifiedItems,
    });

    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    return res.json({
      success: true,
      coupon: validation.coupon,
      discountAmount: validation.discountAmount,
      eligibleSubtotal: validation.eligibleSubtotal,
    });
  } catch (error: unknown) {
    safeLogger.error("[Marketing] ❌ Erreur validation coupon", { err: error });
    return res.status(500).json({ error: "Erreur interne lors de la validation du coupon." });
  }
});

export default router;
