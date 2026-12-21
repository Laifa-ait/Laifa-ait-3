import { Router, Response } from "express";
import { admin, db } from "../../../config/firebase-admin";
import { Product } from "../product.types";
import { PRODUCT_STATUSES, isPubliclyVisible } from "../product.status";
import NodeCache from "node-cache";
import { safeLogger } from "../../../utils/logger";
import { getCategoryQueryAliases } from "../../../utils/categoryCanonical";
import {
  withFirestoreDeadline,
  isFirestoreQuotaError,
  isFirestoreAdminCircuitOpen,
  tripFirestoreQuotaCircuit,
} from "../../../utils/firestoreTimeout";
import { projectPublicStoreProfile } from "./publicStoreProjection";
import { projectProductForCard } from "../productCardProjection";

const cache = new NodeCache({ stdTTL: 300, maxKeys: 1000, useClones: true });

export function clearProductCatalogCache(): void {
  cache.flushAll();
}

function handleCatalogQuotaOrError(
  res: Response,
  label: string,
  error: unknown,
  degradedPayload?: Record<string, unknown>
) {
  if (isFirestoreQuotaError(error)) {
    tripFirestoreQuotaCircuit(label);
    if (degradedPayload) {
      return res.json(degradedPayload);
    }
    return res.status(503).json({
      error: "Quota Firestore temporairement atteint. Veuillez réessayer plus tard.",
      code: "FIRESTORE_QUOTA_EXCEEDED",
    });
  }
  safeLogger.error(`Error in ${label}`, { err: error instanceof Error ? error.message : String(error) });
  return res.status(500).json({ error: "Une erreur interne est survenue." });
}

export const productCatalogRouter = Router();

productCatalogRouter.get("/api/v1/public/home-endless-grid", async (req, res) => {
  const queryLimit = Math.min(Math.max(req.query.limit ? parseInt(String(req.query.limit), 10) : 12, 1), 50);
  const queryOffset = req.query.offset ? Math.max(parseInt(String(req.query.offset), 10), 0) : 0;
  const lastDocId = req.query.lastDocId ? String(req.query.lastDocId).trim() : null;

  // Cache first page (offset 0, no lastDocId) for 300 seconds (5 minutes) regardless of limit (12 or 24)
  const isFirstPage = queryOffset === 0 && !lastDocId;
  res.setHeader(
    "Cache-Control",
    isFirstPage ? "public, max-age=60, stale-while-revalidate=300" : "no-cache, must-revalidate"
  );
  const cacheKey = `home_endless_grid_page_1_l${queryLimit}`;
  if (isFirstPage) {
    const cached = cache.get<{ products: Product[]; nextCursor: string | null }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }
  }

  if (isFirestoreAdminCircuitOpen()) {
    return res.json({ products: [], nextCursor: null, degraded: true });
  }

  try {
    let products: Product[] = [];
    let nextCursor: string | null = null;
    try {
      let finalQ = db.collection("products")
        .where("status", "==", PRODUCT_STATUSES.ACTIVE)
        .orderBy("createdAt", "desc");

      if (lastDocId) {
        const lastDocSnap = await withFirestoreDeadline(() => db.collection("products").doc(lastDocId).get(), null, 1200, "endless_cursor");
        if (lastDocSnap && lastDocSnap.exists) {
          finalQ = finalQ.startAfter(lastDocSnap);
        }
      } else if (queryOffset > 0) {
        finalQ = finalQ.offset(queryOffset);
      }

      finalQ = finalQ.limit(queryLimit);
      let indexFailure = false;
      const snap = await withFirestoreDeadline(
        async () => {
          try {
            return await finalQ.get();
          } catch (innerErr: unknown) {
            const msg = innerErr instanceof Error ? innerErr.message : String(innerErr);
            if (msg.includes("FAILED_PRECONDITION") || msg.includes("requires an index")) {
              indexFailure = true;
            }
            throw innerErr;
          }
        },
        null,
        1500,
        "endless_grid"
      );

      if (!snap) {
        if (!indexFailure || isFirestoreAdminCircuitOpen()) {
          return res.json({ products: [], nextCursor: null, degraded: true });
        }
        throw new Error("Composite index required");
      }

      products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
      if (snap.docs.length === queryLimit && snap.docs.length > 0) {
        nextCursor = snap.docs[snap.docs.length - 1].id;
      }
    } catch {
      const fetchCap = Math.min(queryOffset + queryLimit, 50);
      const snap = await withFirestoreDeadline(() => db.collection("products").limit(fetchCap).get(), null, 1500, "endless_fallback");
      products = (snap?.docs || []).map((doc) => ({ id: doc.id, ...doc.data() } as Product));
      products = products.filter((p) => !p.status || isPubliclyVisible(p));
      products.sort((a, b) => {
        const timeA = typeof a.createdAt === "object" && a.createdAt && "seconds" in a.createdAt 
          ? (a.createdAt as { seconds: number }).seconds * 1000 
          : new Date(String(a.createdAt || 0)).getTime();
        const timeB = typeof b.createdAt === "object" && b.createdAt && "seconds" in b.createdAt 
          ? (b.createdAt as { seconds: number }).seconds * 1000 
          : new Date(String(b.createdAt || 0)).getTime();
        return timeB - timeA;
      });
      products = products.slice(queryOffset, queryOffset + queryLimit);
    }

    const payload = { products: products.map(projectProductForCard), nextCursor };
    if (isFirstPage && products.length > 0) {
      cache.set(cacheKey, payload, 300);
    }
    return res.json(payload);
  } catch (error: unknown) {
    if (isFirestoreQuotaError(error)) {
      return res.json({ products: [], nextCursor: null, degraded: true });
    }
    safeLogger.error("Error in home-endless-grid", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Une erreur interne est survenue." });
  }
});

productCatalogRouter.get("/api/v1/products", async (req, res) => {
  res.setHeader("Cache-Control", "no-cache, must-revalidate");
  const { ids, tag, category, limit: queryLimit, featured, flash, premium, offset: queryOffset } = req.query;
  const parsedLimit = queryLimit ? parseInt(String(queryLimit), 10) : 50;
  const parsedOffset = queryOffset ? parseInt(String(queryOffset), 10) : 0;
  
  if (ids) {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    const idList = String(ids).split(",").map((i) => i.trim()).filter(Boolean);
    if (idList.length === 0) {
      return res.json({ products: [] });
    }
    if (idList.length > 50) {
      return res.status(400).json({ error: "Maximum 50 identifiants autorisés par requête." });
    }

    const uniqueIds = Array.from(new Set(idList));
    const prodMap = new Map<string, Product>();
    const idsToFetch: string[] = [];

    for (const id of uniqueIds) {
      const cachedProduct = process.env.NODE_ENV !== "test" ? cache.get<Product>(`product_raw_${id}`) : undefined;
      if (cachedProduct && isPubliclyVisible(cachedProduct)) {
        prodMap.set(id, cachedProduct);
      } else {
        idsToFetch.push(id);
      }
    }

    if (idsToFetch.length === 0) {
      const products = idList
        .map((id) => prodMap.get(id))
        .filter((p): p is Product => Boolean(p))
        .map(projectProductForCard);
      return res.json({ products });
    }

    if (isFirestoreAdminCircuitOpen()) {
      const cachedProducts = idList
        .map((id) => prodMap.get(id))
        .filter((p): p is Product => Boolean(p))
        .map(projectProductForCard);
      return res.json({ products: cachedProducts, degraded: true });
    }

    try {
      const chunks: string[][] = [];
      for (let i = 0; i < idsToFetch.length; i += 30) {
        chunks.push(idsToFetch.slice(i, i + 30));
      }

      const fetchedPromises = chunks.map(async (chunk) => {
        const snap = await db.collection("products").where(admin.firestore.FieldPath.documentId(), "in", chunk).get();
        return snap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as Product))
          .filter((p) => isPubliclyVisible(p));
      });

      const results = await Promise.all(fetchedPromises);
      for (const prod of results.flat()) {
        prodMap.set(prod.id, prod);
        if (process.env.NODE_ENV !== "test") {
          cache.set(`product_raw_${prod.id}`, prod, 300);
        }
      }

      const products = idList
        .map((id) => prodMap.get(id))
        .filter((p): p is Product => Boolean(p))
        .map(projectProductForCard);
      return res.json({ products });
    } catch (error: unknown) {
      const cachedProducts = idList
        .map((id) => prodMap.get(id))
        .filter((p): p is Product => Boolean(p))
        .map(projectProductForCard);
      return handleCatalogQuotaOrError(res, "products_by_ids", error, { products: cachedProducts, degraded: true });
    }
  }

  const isFeatured = featured === "true";
  const isPremium = premium === "true";
  const isFlash = flash === "true" || req.query.flashSaleActive === "true";

  const cacheKey = tag 
    ? `products_tag_${tag}_o${parsedOffset}` 
    : category 
      ? `products_cat_${category}_${parsedLimit}_o${parsedOffset}` 
      : isFeatured
        ? `products_featured_${parsedLimit}_o${parsedOffset}`
        : isPremium
          ? `products_premium_${parsedLimit}_o${parsedOffset}`
          : isFlash
            ? `products_flash_${parsedLimit}_o${parsedOffset}`
            : `products_all_${parsedLimit}_o${parsedOffset}`;

  const cachedData = cache.get(cacheKey);
  if (cachedData) {
    return res.json(cachedData);
  }
  if (isFirestoreAdminCircuitOpen()) {
    return res.json({ products: [], degraded: true });
  }

  const applyLimitOffset = (queryRef: admin.firestore.Query<admin.firestore.DocumentData>) => {
    let q = queryRef;
    if (parsedOffset > 0) {
      q = q.offset(parsedOffset);
    }
    return q.limit(parsedLimit);
  };

  if (tag) {
    try {
      const tagSnap = await db
        .collection("tags")
        .where("slug", "==", String(tag).toLowerCase().trim())
        .limit(1)
        .get();
      if (tagSnap.empty) {
        const prodSnap = await applyLimitOffset(db.collection("products").where("tags", "array-contains", tag)).get();
        const products = prodSnap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as Product))
          .filter((p) => isPubliclyVisible(p))
          .map(projectProductForCard);
        const responseData = { products };
        cache.set(cacheKey, responseData, 300);
        return res.json(responseData);
      }
      const tagId = tagSnap.docs[0].id;
      const tagData = tagSnap.docs[0].data();

      const prodSnap1 = await applyLimitOffset(db.collection("products").where("tag_id", "==", tagId)).get();
      const prodSnap2 = await applyLimitOffset(db.collection("products").where("tags", "array-contains", tagId)).get();
      const prodSnap3 = await applyLimitOffset(db.collection("products").where("tags", "array-contains", tagData.name)).get();

      const productsMap = new Map<string, Product>();
      [...prodSnap1.docs, ...prodSnap2.docs, ...prodSnap3.docs].forEach((doc) => {
        const prod = { id: doc.id, ...doc.data() } as Product;
        if (isPubliclyVisible(prod)) {
          productsMap.set(doc.id, projectProductForCard(prod));
        }
      });

      const responseData = { products: Array.from(productsMap.values()) };
      cache.set(cacheKey, responseData, 900);
      return res.json(responseData);
    } catch (error: unknown) {
      return handleCatalogQuotaOrError(res, "products_by_tag", error, { products: [], degraded: true });
    }
  } else if (category) {
    try {
      const q = db.collection("products").where("category", "==", String(category));
      const snap = await applyLimitOffset(q).get();
      const products = snap.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Product))
        .filter((p) => isPubliclyVisible(p))
        .map(projectProductForCard);
      const responseData = { products };
      cache.set(cacheKey, responseData, 600);
      return res.json(responseData);
    } catch (error: unknown) {
      return handleCatalogQuotaOrError(res, "products_by_category", error, { products: [], degraded: true });
    }
  } else if (isFeatured) {
    try {
      let products: Product[] = [];
      try {
        const q = db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .orderBy("salesCount", "desc");
        const snap = await applyLimitOffset(q).get();
        products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
      } catch (innerErr: unknown) {
        if (isFirestoreQuotaError(innerErr)) throw innerErr;
        safeLogger.warn("Index not found or failed for featured query. Falling back to in-memory sorting.");
        const fallbackLimit = Math.min(Math.max(parsedOffset + parsedLimit, 24), 100);
        const snap = await db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .limit(fallbackLimit)
          .get();
        products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
        products.sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0));
        products = products.slice(parsedOffset, parsedOffset + parsedLimit);
      }
      const responseData = { products: products.map(projectProductForCard) };
      cache.set(cacheKey, responseData, 300);
      return res.json(responseData);
    } catch (error: unknown) {
      return handleCatalogQuotaOrError(res, "products_featured", error, { products: [], degraded: true });
    }
  } else if (isPremium) {
    try {
      let products: Product[] = [];
      try {
        const q = db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .where("isPremium", "==", true);
        const snap = await applyLimitOffset(q).get();
        products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
      } catch (innerErr: unknown) {
        if (isFirestoreQuotaError(innerErr)) throw innerErr;
        safeLogger.warn("Index not found or failed for premium query. Falling back to in-memory filtering.");
        const fallbackLimit = Math.min(Math.max(parsedOffset + parsedLimit, 24), 100);
        const snap = await db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .limit(fallbackLimit)
          .get();
        products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
        products = products.filter(p => (p as Product & { isPremium?: boolean }).isPremium === true).slice(parsedOffset, parsedOffset + parsedLimit);
      }
      const responseData = { products: products.map(projectProductForCard) };
      cache.set(cacheKey, responseData, 300);
      return res.json(responseData);
    } catch (error: unknown) {
      return handleCatalogQuotaOrError(res, "products_premium", error, { products: [], degraded: true });
    }
  } else if (isFlash) {
    try {
      let products: Product[] = [];
      try {
        const q = db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .where("flashSaleActive", "==", true);
        const snap = await applyLimitOffset(q).get();
        products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
      } catch (innerErr: unknown) {
        if (isFirestoreQuotaError(innerErr)) throw innerErr;
        safeLogger.warn("Index not found or failed for flash query. Falling back to in-memory filtering.");
        const fallbackLimit = Math.min(Math.max(parsedOffset + parsedLimit, 24), 100);
        const snap = await db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .limit(fallbackLimit)
          .get();
        products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
        products = products.filter(p => p.flashSaleActive === true).slice(parsedOffset, parsedOffset + parsedLimit);
      }
      const responseData = { products: products.map(projectProductForCard) };
      cache.set(cacheKey, responseData, 120);
      return res.json(responseData);
    } catch (error: unknown) {
      return handleCatalogQuotaOrError(res, "products_flash", error, { products: [], degraded: true });
    }
  } else {
    try {
      let products: Product[] = [];
      try {
        const q = db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .orderBy("createdAt", "desc");
        const snap = await applyLimitOffset(q).get();
        products = snap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as Product))
          .filter((p) => isPubliclyVisible(p));
      } catch (innerErr: unknown) {
        if (isFirestoreQuotaError(innerErr)) throw innerErr;
        const fallbackLimit = Math.min(Math.max(parsedOffset + parsedLimit, 24), 100);
        const snap = await db.collection("products")
          .where("status", "==", PRODUCT_STATUSES.ACTIVE)
          .limit(fallbackLimit)
          .get();
        products = snap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as Product))
          .filter((p) => isPubliclyVisible(p));
        products.sort((a, b) => {
          const timeA = typeof a.createdAt === "object" && a.createdAt && "seconds" in a.createdAt 
            ? (a.createdAt as { seconds: number }).seconds * 1000 
            : new Date(String(a.createdAt || 0)).getTime();
          const timeB = typeof b.createdAt === "object" && b.createdAt && "seconds" in b.createdAt 
            ? (b.createdAt as { seconds: number }).seconds * 1000 
            : new Date(String(b.createdAt || 0)).getTime();
          return timeB - timeA;
        });
        products = products.slice(parsedOffset, parsedOffset + parsedLimit);
      }
      const responseData = { products: products.map(projectProductForCard) };
      cache.set(cacheKey, responseData, 600);
      return res.json(responseData);
    } catch (error: unknown) {
      return handleCatalogQuotaOrError(res, "products_default", error, { products: [], degraded: true });
    }
  }
});

productCatalogRouter.get("/api/v1/products/shop", async (req, res) => {
  try {
    const { category, subcategory, subsubcategory, wilaya, tag, limit: queryLimit, offset: queryOffset } = req.query;
    const parsedLimit = Math.min(Math.max(queryLimit ? parseInt(String(queryLimit), 10) : 24, 1), 100);
    const parsedOffset = Math.max(queryOffset ? parseInt(String(queryOffset), 10) : 0, 0);

    const cacheKey = `shop_${category || "all"}_${subcategory || ""}_${subsubcategory || ""}_${wilaya || "all"}_${tag || ""}_l${parsedLimit}_o${parsedOffset}`;
    if (process.env.NODE_ENV !== "test") {
      const cached = cache.get(cacheKey);
      if (cached) return res.json(cached);
    }
    if (isFirestoreAdminCircuitOpen()) {
      return res.json({ products: [], hasMore: false, totalCount: 0, degraded: true });
    }

    let queryRef: admin.firestore.Query<admin.firestore.DocumentData> = db.collection("products");
    queryRef = queryRef.where("status", "==", PRODUCT_STATUSES.ACTIVE);

    if (category && category !== "Tous") {
      const aliases = getCategoryQueryAliases(String(category));
      if (aliases.length > 1) {
        queryRef = queryRef.where("category", "in", aliases);
      } else {
        queryRef = queryRef.where("category", "==", String(category));
      }
    }
    if (subcategory) {
      queryRef = queryRef.where("subcategory", "==", String(subcategory));
    }
    if (wilaya && wilaya !== "Tous") {
      queryRef = queryRef.where("wilaya", "==", String(wilaya));
    }

    const shopFetchLimit = Math.min(Math.max(parsedOffset + parsedLimit + 20, 40), 100);
    const snap = await queryRef.limit(shopFetchLimit).get();
    let products = snap.docs.map((doc) => {
      const data = doc.data() as Product & Record<string, unknown>;
      const subSub = (data.subSubCategory || data.subsubcategory || "") as string;
      return {
        ...data,
        id: doc.id,
        subSubCategory: subSub || undefined,
        subsubcategory: subSub || undefined,
      } as Product;
    });

    if (subsubcategory) {
      const targetSub = String(subsubcategory).trim().toLowerCase();
      products = products.filter((p) => {
        const s = ((p.subSubCategory || p.subsubcategory || "") as string).trim().toLowerCase();
        return s === targetSub || p.name?.toLowerCase().includes(targetSub);
      });
    }

    if (tag) {
      const tagStr = String(tag).toLowerCase().trim();
      products = products.filter((p) => 
        (Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase() === tagStr)) ||
        ((p as Product & { tag_id?: string }).tag_id && String((p as Product & { tag_id?: string }).tag_id).toLowerCase() === tagStr)
      );
    }

    products.sort((a, b) => {
      const dateA = new Date(String(a.createdAt || 0)).getTime();
      const dateB = new Date(String(b.createdAt || 0)).getTime();
      return dateB - dateA;
    });

    const paginatedProducts = products
      .slice(parsedOffset, parsedOffset + parsedLimit)
      .map(projectProductForCard);
    const payload = {
      products: paginatedProducts,
      hasMore: products.length > parsedOffset + parsedLimit,
      totalCount: products.length
    };
    if (process.env.NODE_ENV !== "test") {
      cache.set(cacheKey, payload, 180);
    }
    return res.json(payload);
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "products_shop", error, { products: [], hasMore: false, totalCount: 0, degraded: true });
  }
});

productCatalogRouter.post("/api/v1/products/batch", async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ error: "ids must be an array of product IDs" });
    }
    if (ids.length === 0) {
      return res.json({ products: [] });
    }
    if (ids.length > 50) {
      return res.status(400).json({ error: "Maximum 50 identifiants autorisés par requête batch." });
    }

    const uniqueIds = Array.from(new Set(ids.filter((id): id is string => typeof id === "string" && id.trim().length > 0)));
    const products: Product[] = [];
    const idsToFetch: string[] = [];

    for (const id of uniqueIds) {
      const cachedProduct = process.env.NODE_ENV !== "test" ? cache.get<Product>(`product_raw_${id}`) : undefined;
      if (cachedProduct && isPubliclyVisible(cachedProduct)) {
        products.push(projectProductForCard(cachedProduct));
      } else {
        idsToFetch.push(id);
      }
    }

    if (idsToFetch.length > 0 && isFirestoreAdminCircuitOpen()) {
      return res.json({ products, degraded: true });
    }

    const chunks: string[][] = [];
    const chunkSize = 30;
    for (let i = 0; i < idsToFetch.length; i += chunkSize) {
      chunks.push(idsToFetch.slice(i, i + chunkSize));
    }

    for (const chunk of chunks) {
      const snap = await db.collection("products")
        .where(admin.firestore.FieldPath.documentId(), "in", chunk)
        .get();
      snap.docs.forEach((doc) => {
        const prod = { id: doc.id, ...doc.data() } as Product;
        if (isPubliclyVisible(prod)) {
          products.push(projectProductForCard(prod));
          if (process.env.NODE_ENV !== "test") {
            cache.set(`product_raw_${doc.id}`, prod, 300);
          }
        }
      });
    }

    return res.json({ products });
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "products_batch", error, { products: [], degraded: true });
  }
});

productCatalogRouter.get("/api/v1/products/cross-sell", async (req, res) => {
  try {
    const { sellerId, category, currentProductId, limit: qLimit } = req.query;
    if (!sellerId) {
      return res.status(400).json({ error: "sellerId is required" });
    }
    const parsedLimit = Math.min(Math.max(qLimit ? parseInt(String(qLimit), 10) : 4, 1), 20);
    const cacheKey = `cross_sell_${sellerId}_${category || ""}_${currentProductId || ""}_${parsedLimit}`;
    if (process.env.NODE_ENV !== "test") {
      const cached = cache.get(cacheKey);
      if (cached) return res.json(cached);
    }
    if (isFirestoreAdminCircuitOpen()) {
      return res.json({ products: [], degraded: true });
    }

    if (category) {
      const snap1 = await db.collection("products")
        .where("sellerId", "==", String(sellerId))
        .where("category", "==", String(category))
        .where("status", "==", PRODUCT_STATUSES.ACTIVE)
        .limit(parsedLimit)
        .get();
      if (!snap1.empty) {
        const products = snap1.docs.map(doc => projectProductForCard({ id: doc.id, ...doc.data() } as Product));
        const payload = { products };
        if (process.env.NODE_ENV !== "test") cache.set(cacheKey, payload, 300);
        return res.json(payload);
      }
    }

    const snap2 = await db.collection("products")
      .where("sellerId", "==", String(sellerId))
      .where("status", "==", PRODUCT_STATUSES.ACTIVE)
      .limit(parsedLimit + 1)
      .get();
    
    let products = snap2.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
    if (currentProductId) {
      products = products.filter(p => p.id !== String(currentProductId));
    }
    products = products.slice(0, parsedLimit).map(projectProductForCard);

    const payload = { products };
    if (process.env.NODE_ENV !== "test") cache.set(cacheKey, payload, 300);
    return res.json(payload);
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "products_cross_sell", error, { products: [], degraded: true });
  }
});

productCatalogRouter.get("/api/v1/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `product_raw_${id}`;
    if (process.env.NODE_ENV !== "test") {
      const cached = cache.get<Record<string, unknown>>(cacheKey);
      if (cached && isPubliclyVisible(cached as { status?: string })) return res.json(cached);
    }
    if (isFirestoreAdminCircuitOpen()) {
      return res.status(503).json({
        error: "Quota Firestore temporairement atteint. Veuillez réessayer plus tard.",
        code: "FIRESTORE_QUOTA_EXCEEDED",
      });
    }

    const docRef = db.collection("products").doc(id);
    const snap = await docRef.get();
    if (!snap.exists || !isPubliclyVisible(snap.data() as { status?: string })) {
      return res.status(404).json({ error: "Product not found" });
    }
    const data = { id: snap.id, ...snap.data() } as Record<string, unknown>;
    const variants = (Array.isArray(data.variants) ? data.variants : []) as Array<Record<string, unknown>>;
    if (variants.length > 0) {
      const activeVars = variants.filter((v) => v.isActive !== false);
      const targetVars = activeVars.length > 0 ? activeVars : variants;

      const currentColors = Array.isArray(data.colors) ? (data.colors as string[]).filter(Boolean) : [];
      if (currentColors.length === 0) {
        const derived = new Set<string>();
        targetVars.forEach((v) => {
          if (typeof v.color === "string" && v.color.trim()) derived.add(v.color.trim());
          else if (typeof v.name === "string" && v.name.includes(" - ")) {
            const c = v.name.split(" - ")[0]?.trim();
            if (c) derived.add(c);
          }
        });
        if (derived.size > 0) data.colors = Array.from(derived);
      }

      const currentSizes = Array.isArray(data.sizes) ? (data.sizes as string[]).filter(Boolean) : [];
      if (currentSizes.length === 0) {
        const derived = new Set<string>();
        targetVars.forEach((v) => {
          if (typeof v.size === "string" && v.size.trim()) derived.add(v.size.trim());
          else if (typeof v.name === "string" && v.name.includes(" - ")) {
            const s = v.name.split(" - ")[1]?.trim();
            if (s) derived.add(s);
          }
        });
        if (derived.size > 0) data.sizes = Array.from(derived);
      }
    }
    if (process.env.NODE_ENV !== "test") cache.set(cacheKey, data, 120);
    return res.json(data);
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "product_detail", error);
  }
});

productCatalogRouter.get("/api/v1/products-by-tag", async (req, res) => {
  try {
    const { tag } = req.query;
    if (!tag) {
      return res.status(400).json({ error: "Le slug du tag est requis" });
    }

    const cacheKey = `products_tag_obj_${tag}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      safeLogger.debug("[Cache Hit] Serving from memory", { cacheKey });
      return res.json(cachedData);
    }
    if (isFirestoreAdminCircuitOpen()) {
      return res.json({ products: [], tag: { name: tag, slug: tag }, degraded: true });
    }

    const tagSnap = await db
      .collection("tags")
      .where("slug", "==", String(tag).toLowerCase().trim())
      .limit(1)
      .get();
    if (tagSnap.empty) {
      return res.json({ products: [], tag: { name: tag, slug: tag } });
    }
    const tagId = tagSnap.docs[0].id;
    const tagData = tagSnap.docs[0].data();

    const prodSnap1 = await db
      .collection("products")
      .where("tag_id", "==", tagId)
      .limit(50)
      .get();
    const prodSnap2 = await db
      .collection("products")
      .where("tags", "array-contains", tagId)
      .limit(50)
      .get();
    const prodSnap3 = await db
      .collection("products")
      .where("tags", "array-contains", tagData.name)
      .limit(50)
      .get();

    const productsMap = new Map<string, Product>();
    [...prodSnap1.docs, ...prodSnap2.docs, ...prodSnap3.docs].forEach(
      (doc) => {
        const prod = { id: doc.id, ...doc.data() } as Product;
        if (isPubliclyVisible(prod)) {
          productsMap.set(doc.id, projectProductForCard(prod));
        }
      },
    );

    const responseData = {
      products: Array.from(productsMap.values()),
      tag: { id: tagId, name: tagData.name, slug: tag },
    };
    cache.set(cacheKey, responseData, 900);
    res.json(responseData);
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "products_by_tag_obj", error, { products: [], tag: { name: req.query.tag, slug: req.query.tag }, degraded: true });
  }
});

productCatalogRouter.get("/api/v1/products-by-id/:id", async (req, res) => {
  res.setHeader("Cache-Control", "no-cache, must-revalidate");
  try {
    const { id } = req.params;
    const productCacheKey = `product_detail_${id}`;
    if (process.env.NODE_ENV !== "test") {
      const cachedDetail = cache.get(productCacheKey);
      if (cachedDetail) return res.json(cachedDetail);
    }
    if (isFirestoreAdminCircuitOpen()) {
      return res.status(503).json({
        error: "Quota Firestore temporairement atteint. Veuillez réessayer plus tard.",
        code: "FIRESTORE_QUOTA_EXCEEDED",
      });
    }

    const docSnap = await db.collection("products").doc(id).get();
    if (!docSnap.exists || !isPubliclyVisible(docSnap.data() as { status?: string })) {
      return res.status(404).json({ error: "Product not found" });
    }
    const product = { id: docSnap.id, ...docSnap.data() } as { id: string; sellerId?: string; shopId?: string; [key: string]: unknown };
    const variants = (Array.isArray(product.variants) ? product.variants : []) as Array<Record<string, unknown>>;
    if (variants.length > 0) {
      const activeVars = variants.filter((v) => v.isActive !== false);
      const targetVars = activeVars.length > 0 ? activeVars : variants;

      const currentColors = Array.isArray(product.colors) ? (product.colors as string[]).filter(Boolean) : [];
      if (currentColors.length === 0) {
        const derived = new Set<string>();
        targetVars.forEach((v) => {
          if (typeof v.color === "string" && v.color.trim()) derived.add(v.color.trim());
          else if (typeof v.name === "string" && v.name.includes(" - ")) {
            const c = v.name.split(" - ")[0]?.trim();
            if (c) derived.add(c);
          }
        });
        if (derived.size > 0) product.colors = Array.from(derived);
      }

      const currentSizes = Array.isArray(product.sizes) ? (product.sizes as string[]).filter(Boolean) : [];
      if (currentSizes.length === 0) {
        const derived = new Set<string>();
        targetVars.forEach((v) => {
          if (typeof v.size === "string" && v.size.trim()) derived.add(v.size.trim());
          else if (typeof v.name === "string" && v.name.includes(" - ")) {
            const s = v.name.split(" - ")[1]?.trim();
            if (s) derived.add(s);
          }
        });
        if (derived.size > 0) product.sizes = Array.from(derived);
      }
    }

    const subSub = (product.subSubCategory || product.subsubcategory || "") as string;
    if (subSub) {
      product.subSubCategory = subSub;
      product.subsubcategory = subSub;
    }
    
    let shop: Record<string, unknown> | null = null;
    const sellerId = product.sellerId || product.shopId;
    if (sellerId) {
      const shopCacheKey = `seller_shop_meta_${sellerId}`;
      const cachedShop = process.env.NODE_ENV !== "test" ? cache.get<Record<string, unknown>>(shopCacheKey) : undefined;
      if (cachedShop) {
        shop = cachedShop;
      } else {
        const [sellerSnap, shopSnap, pubSnap, userSnap] = await Promise.all([
          db.collection("sellers").doc(sellerId).get().catch(() => null),
          db.collection("shops").doc(sellerId).get().catch(() => null),
          db.collection("publicProfiles").doc(sellerId).get().catch(() => null),
          db.collection("users").doc(sellerId).get().catch(() => null),
        ]);

        const sData = sellerSnap && sellerSnap.exists ? sellerSnap.data() : {};
        const shData = shopSnap && shopSnap.exists ? shopSnap.data() : {};
        const pData = pubSnap && pubSnap.exists ? pubSnap.data() : {};
        const uData = userSnap && userSnap.exists ? userSnap.data() : {};

        const mergedShopName =
          shData?.shopName ||
          sData?.shopName ||
          pData?.shopName ||
          uData?.shopName ||
          product.sellerShopName ||
          product.storeName ||
          product.sellerName ||
          uData?.displayName ||
          "Boutique Olmart";

        const mergedWilaya =
          shData?.wilaya ||
          sData?.wilaya ||
          pData?.wilaya ||
          uData?.wilaya ||
          product.sellerWilaya ||
          product.wilaya ||
          "";

        const mergedLogo =
          shData?.logoUrl ||
          sData?.logoUrl ||
          pData?.logoUrl ||
          uData?.logoUrl ||
          uData?.photoURL ||
          product.sellerLogo ||
          null;

        const projectedShop = projectPublicStoreProfile(sellerId, {
          userData: uData,
          pubData: pData,
          sellerData: sData,
          shopData: shData,
          fallbackName: String(mergedShopName),
        });

        shop = {
          ...projectedShop,
          id: sellerId,
          shopName: mergedShopName,
          supportPhone: shData?.supportPhone || pData?.supportPhone || null,
          wilaya: mergedWilaya,
          logoUrl: mergedLogo,
          avgPreparationTime: shData?.avgPreparationTime || sData?.avgPreparationTime || pData?.avgPreparationTime || "24-48h",
        };

        if (process.env.NODE_ENV !== "test") cache.set(shopCacheKey, shop, 300);
      }
    }

    if (!shop && (product.sellerName || product.storeName || product.sellerId)) {
      shop = {
        id: sellerId || "boutique",
        shopName: product.sellerShopName || product.storeName || product.sellerName || "Boutique Vendeur",
        logoUrl: product.sellerLogo || null,
        wilaya: product.wilaya || product.sellerWilaya || "",
        phone: product.sellerPhone || null,
        supportPhone: product.sellerPhone || null,
      };
    }

    // Ensure product seller metadata is synced
    if (!product.sellerPhone && shop?.phone) {
      product.sellerPhone = shop.phone;
    }
    if (!product.sellerShopName && shop?.shopName) {
      product.sellerShopName = shop.shopName;
    }
    if (!product.storeName && shop?.shopName) {
      product.storeName = shop.shopName;
    }
    if (!product.wilaya && shop?.wilaya) {
      product.wilaya = shop.wilaya;
    }
    
    const payload = { product, shop };
    if (process.env.NODE_ENV !== "test") cache.set(productCacheKey, payload, 120);
    return res.json(payload);
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "product_by_id_detail", error);
  }
});

productCatalogRouter.get("/api/v1/products-by-id/:id/reviews", async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `product_reviews_${id}`;
    if (process.env.NODE_ENV !== "test") {
      const cached = cache.get(cacheKey);
      if (cached) return res.json(cached);
    }
    if (isFirestoreAdminCircuitOpen()) {
      return res.json({ reviews: [], degraded: true });
    }
    
    interface FirestoreReview {
      id: string;
      createdAt?: string | admin.firestore.Timestamp | { toDate(): Date };
      [key: string]: unknown;
    }

    const reviewsSnap = await db.collection("reviews").where("productId", "==", id).limit(100).get();
    const loadedReviews: FirestoreReview[] = reviewsSnap.docs.map(doc => {
      const data = doc.data();
      const review: FirestoreReview = {
        id: doc.id,
        createdAt: data.createdAt,
        ...data
      };
      return review;
    });
    
    loadedReviews.sort((a: FirestoreReview, b: FirestoreReview) => {
      const getTimestamp = (val: FirestoreReview["createdAt"]) => {
        if (!val) return 0;
        if (val instanceof admin.firestore.Timestamp) {
          return val.toDate().getTime();
        }
        if (typeof val === "object" && "toDate" in val) {
          const hasToDate = val as { toDate(): { getTime(): number } };
          if (typeof hasToDate.toDate === "function") {
            return hasToDate.toDate().getTime();
          }
        }
        return new Date(String(val)).getTime();
      };
      const ta = getTimestamp(a.createdAt);
      const tb = getTimestamp(b.createdAt);
      return tb - ta;
    });
    
    const payload = { reviews: loadedReviews };
    if (process.env.NODE_ENV !== "test") cache.set(cacheKey, payload, 180);
    return res.json(payload);
  } catch (error: unknown) {
    return handleCatalogQuotaOrError(res, "product_reviews", error, { reviews: [], degraded: true });
  }
});
