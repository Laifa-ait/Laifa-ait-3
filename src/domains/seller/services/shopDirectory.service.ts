import { db } from "../../../config/firebase-admin";
import { USER_STATUSES } from "../../user/user.status";
import { PublicShopDTO } from "../shop.types";
import { buildWhitelistedShopDTO } from "../shopPublic.projection";
import { aggregateSellerEngagementMetrics, rankPublicShops } from "./shopRanking.service";

/**
 * Récupère les vendeurs actifs autorisés, enrichit chaque boutique avec ses
 * ventes et recherches réelles Firestore, puis trie par popularité décroissante.
 */
export async function fetchRankedActiveSellerDirectory(limitCount: number): Promise<PublicShopDTO[]> {
  const [usersSnap, publicProfilesSnap] = await Promise.all([
    db.collection("users").where("role", "==", "seller").limit(limitCount).get(),
    db.collection("publicProfiles").limit(limitCount).get(),
  ]);

  const pubProfilesMap = new Map<string, Record<string, unknown>>();
  publicProfilesSnap.docs.forEach((d) => {
    pubProfilesMap.set(d.id, d.data() || {});
  });

  const baseShops: PublicShopDTO[] = [];
  const activeSellerIds = new Set<string>();

  for (const userDoc of usersSnap.docs) {
    if (!userDoc.exists) continue;
    const userData = userDoc.data() || {};
    if ((typeof userData.role === "string" ? userData.role.trim() : "") !== "seller") continue;
    if ((typeof userData.status === "string" ? userData.status.trim().toLowerCase() : "") !== USER_STATUSES.ACTIVE) continue;
    activeSellerIds.add(userDoc.id);
    baseShops.push(buildWhitelistedShopDTO(userDoc.id, userData, pubProfilesMap.get(userDoc.id) || {}));
  }

  if (baseShops.length === 0) return [];

  const metricsMap = await aggregateSellerEngagementMetrics(activeSellerIds);
  const enrichedShops = baseShops.map((shop) => {
    const metrics = metricsMap.get(shop.sellerId);
    if (!metrics) return shop;
    return {
      ...shop,
      salesCount: Math.max(shop.salesCount ?? 0, metrics.salesCount),
      searchCount: Math.max(shop.searchCount ?? 0, metrics.searchCount),
      viewsCount: Math.max(shop.viewsCount ?? 0, metrics.viewsCount),
      productsCount: metrics.activeProductsCount > 0 ? metrics.activeProductsCount : shop.productsCount,
    };
  });

  return rankPublicShops(enrichedShops);
}
