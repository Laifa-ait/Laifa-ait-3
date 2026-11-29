import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { PublicShopDTO } from "../shop.types";

export interface SellerEngagementMetrics {
  salesCount: number;
  searchCount: number;
  viewsCount: number;
  activeProductsCount: number;
}

export interface ShopRankingSignals {
  salesCount: number;
  searchCount: number;
  viewsCount: number;
  followersCount: number;
  rating: number | null;
  reviewsCount: number;
  productsCount: number;
  isVerified: boolean;
  sellerTrustScore: number | null;
}

const EXCLUDED_ORDER_STATUSES = new Set([
  "cancelled",
  "canceled",
  "refunded",
  "rejected",
  "failed",
]);

function toNonNegativeInt(val: unknown): number {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) return 0;
  return Math.floor(val);
}

/**
 * Algorithme déterministe de classement des boutiques Olmart.
 * Priorise en tête les vendeurs ayant le plus de ventes réelles et les plus recherchés,
 * puis décroît naturellement selon l'engagement et la qualité vérifiée.
 */
export function computeShopPopularityScore(signals: ShopRankingSignals): number {
  const sales = Math.max(0, signals.salesCount);
  const searches = Math.max(0, signals.searchCount);
  const views = Math.max(0, signals.viewsCount);
  const followers = Math.max(0, signals.followersCount);
  const reviews = Math.max(0, signals.reviewsCount);
  const rating = signals.rating !== null && Number.isFinite(signals.rating) ? Math.max(0, Math.min(5, signals.rating)) : 0;
  const products = Math.max(0, signals.productsCount);
  const trust = signals.sellerTrustScore !== null && Number.isFinite(signals.sellerTrustScore)
    ? Math.max(0, Math.min(100, signals.sellerTrustScore))
    : 0;

  const salesWeight = sales * 14 + Math.log1p(sales) * 28;
  const searchWeight = searches * 7 + Math.log1p(searches) * 20;
  const interestWeight = views * 1.2 + followers * 1.5;
  const qualityWeight = rating * Math.min(reviews, 50) * 0.8 + Math.min(products, 40) * 0.5;
  const trustWeight = (signals.isVerified ? 12 : 0) + (trust / 100) * 8;

  const total = salesWeight + searchWeight + interestWeight + qualityWeight + trustWeight;
  return Number(total.toFixed(2));
}

/**
 * Classe les boutiques par score composite décroissant (ventes + recherches en priorité),
 * puis assigne un rang explicite 1..N.
 */
export function rankPublicShops<T extends PublicShopDTO>(shops: T[]): T[] {
  const scored = shops.map((shop) => {
    const salesCount = toNonNegativeInt(shop.salesCount);
    const searchCount = toNonNegativeInt(shop.searchCount);
    const viewsCount = toNonNegativeInt(shop.viewsCount);
    const popularityScore = computeShopPopularityScore({
      salesCount,
      searchCount,
      viewsCount,
      followersCount: toNonNegativeInt(shop.followersCount),
      rating: shop.rating,
      reviewsCount: toNonNegativeInt(shop.reviewsCount),
      productsCount: toNonNegativeInt(shop.productsCount),
      isVerified: Boolean(shop.isVerified),
      sellerTrustScore: shop.sellerTrustScore,
    });

    return {
      ...shop,
      salesCount,
      searchCount,
      viewsCount,
      popularityScore,
    };
  });

  scored.sort((a, b) => {
    if (b.popularityScore !== a.popularityScore) return b.popularityScore - a.popularityScore;
    if (b.salesCount !== a.salesCount) return b.salesCount - a.salesCount;
    if (b.searchCount !== a.searchCount) return b.searchCount - a.searchCount;
    if (b.viewsCount !== a.viewsCount) return b.viewsCount - a.viewsCount;
    const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0);
    if (ratingDiff !== 0) return ratingDiff;
    return (a.shopName || "").localeCompare(b.shopName || "", "fr", { sensitivity: "base" });
  });

  return scored.map((shop, idx) => ({
    ...shop,
    rankPosition: idx + 1,
  }));
}

function getOrInitMetrics(map: Map<string, SellerEngagementMetrics>, sellerId: string): SellerEngagementMetrics {
  const existing = map.get(sellerId);
  if (existing) return existing;
  const created: SellerEngagementMetrics = {
    salesCount: 0,
    searchCount: 0,
    viewsCount: 0,
    activeProductsCount: 0,
  };
  map.set(sellerId, created);
  return created;
}

/**
 * Agrège en lecture seule les métriques réelles (commandes non annulées, produits actifs,
 * recherches/vues boutique) depuis Firestore pour les vendeurs actifs.
 * Chaque source est isolée afin de ne jamais casser l'annuaire si une collection est vide.
 */
export async function aggregateSellerEngagementMetrics(
  activeSellerIds: Set<string>
): Promise<Map<string, SellerEngagementMetrics>> {
  const metricsMap = new Map<string, SellerEngagementMetrics>();
  if (activeSellerIds.size === 0) return metricsMap;

  const productSalesFallback = new Map<string, number>();

  const [ordersRes, productsRes, analyticsRes] = await Promise.allSettled([
    db.collection("orders").limit(600).get(),
    db.collection("products").where("status", "==", "active").limit(600).get(),
    db.collection("seller_analytics").limit(300).get(),
  ]);

  if (ordersRes.status === "fulfilled") {
    for (const doc of ordersRes.value.docs) {
      const d = doc.data() as Record<string, unknown> | undefined;
      if (!d) continue;
      // Vérifie la signature réelle d'une commande (évite toute pollution de collections hétérogènes)
      const looksLikeOrder =
        Array.isArray(d.items) ||
        typeof d.total === "number" ||
        typeof d.totalPrice === "number" ||
        typeof d.orderNumber === "string";
      if (!looksLikeOrder) continue;

      const status = typeof d.status === "string" ? d.status.trim().toLowerCase() : "";
      if (EXCLUDED_ORDER_STATUSES.has(status)) continue;

      const orderSellerIds = new Set<string>();
      if (typeof d.sellerId === "string" && activeSellerIds.has(d.sellerId)) {
        orderSellerIds.add(d.sellerId);
      }
      if (Array.isArray(d.sellerIds)) {
        for (const sid of d.sellerIds) {
          if (typeof sid === "string" && activeSellerIds.has(sid)) {
            orderSellerIds.add(sid);
          }
        }
      }
      if (orderSellerIds.size === 0 && Array.isArray(d.items)) {
        for (const item of d.items) {
          if (item && typeof item === "object") {
            const sid = (item as Record<string, unknown>).sellerId;
            if (typeof sid === "string" && activeSellerIds.has(sid)) {
              orderSellerIds.add(sid);
            }
          }
        }
      }

      for (const sid of orderSellerIds) {
        const entry = getOrInitMetrics(metricsMap, sid);
        entry.salesCount += 1;
      }
    }
  } else {
    safeLogger.warn("[ShopRanking] Orders aggregation skipped", { err: String(ordersRes.reason) });
  }

  if (productsRes.status === "fulfilled") {
    for (const doc of productsRes.value.docs) {
      const d = doc.data() as Record<string, unknown> | undefined;
      if (!d) continue;
      const sellerId = typeof d.sellerId === "string" ? d.sellerId : "";
      const looksLikeProduct =
        typeof d.price === "number" || typeof d.name === "string" || typeof d.title === "string";
      if (!sellerId || !looksLikeProduct || !activeSellerIds.has(sellerId)) continue;

      const status = typeof d.status === "string" ? d.status.trim().toLowerCase() : "active";
      if (status && status !== "active" && status !== "published") continue;

      const entry = getOrInitMetrics(metricsMap, sellerId);
      entry.activeProductsCount += 1;
      entry.viewsCount += toNonNegativeInt(d.viewsCount);

      const pSales = toNonNegativeInt(d.salesCount);
      if (pSales > 0) {
        productSalesFallback.set(sellerId, (productSalesFallback.get(sellerId) || 0) + pSales);
      }
    }
  } else {
    safeLogger.warn("[ShopRanking] Products aggregation skipped", { err: String(productsRes.reason) });
  }

  if (analyticsRes.status === "fulfilled") {
    for (const doc of analyticsRes.value.docs) {
      if (!activeSellerIds.has(doc.id)) continue;
      const d = doc.data() as Record<string, unknown> | undefined;
      if (!d) continue;
      const hasAnalyticsField =
        typeof d.searchClicks === "number" ||
        typeof d.storeViews === "number" ||
        typeof d.productViews === "number" ||
        typeof d.searchCount === "number";
      if (!hasAnalyticsField) continue;

      const entry = getOrInitMetrics(metricsMap, doc.id);
      entry.searchCount += toNonNegativeInt(d.searchClicks) + toNonNegativeInt(d.searchCount);
      entry.viewsCount += toNonNegativeInt(d.storeViews) + toNonNegativeInt(d.productViews);
    }
  } else {
    safeLogger.warn("[ShopRanking] Analytics aggregation skipped", { err: String(analyticsRes.reason) });
  }

  // Conserve le maximum entre les commandes agrégées et les ventes enregistrées sur produits
  for (const [sid, pSales] of productSalesFallback.entries()) {
    const entry = getOrInitMetrics(metricsMap, sid);
    if (pSales > entry.salesCount) {
      entry.salesCount = pSales;
    }
  }

  return metricsMap;
}
