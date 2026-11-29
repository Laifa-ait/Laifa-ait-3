import { describe, it, expect, vi } from "vitest";
import type { PublicShopDTO } from "../domains/seller/shop.types";

vi.mock("../config/firebase-admin", () => ({
  db: {
    collection: () => ({
      limit: () => ({ get: async () => ({ docs: [] }) }),
      where: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
    }),
  },
}));

import {
  computeShopPopularityScore,
  rankPublicShops,
} from "../domains/seller/services/shopRanking.service";

function makeShop(overrides: Partial<PublicShopDTO>): PublicShopDTO {
  return {
    id: overrides.id || "seller_1",
    sellerId: overrides.sellerId || overrides.id || "seller_1",
    shopName: overrides.shopName || "Boutique Test",
    slogan: "",
    description: "Description",
    shopDescription: "Description",
    logoUrl: "",
    bannerUrl: "",
    wilaya: "16 - Alger",
    commune: "Alger Centre",
    category: "Général",
    categories: ["Général"],
    rating: 4.5,
    reviewsCount: 5,
    sellerTrustScore: 80,
    productsCount: 10,
    isVerified: true,
    status: "active",
    avgPreparationTime: "24h",
    returnPolicy: "7 jours",
    legalStatus: "Commerçant",
    followersCount: 10,
    salesCount: 0,
    searchCount: 0,
    viewsCount: 0,
    badge: "Vendeur Vérifié",
    ...overrides,
  };
}

describe("Shop Popularity & Sales Ranking Engine", () => {
  it("places vendors with the highest sales and search demand strictly at the top in descending order", () => {
    const lowActivity = makeShop({
      id: "shop_low",
      shopName: "Nouvelle Boutique",
      salesCount: 1,
      searchCount: 2,
      viewsCount: 5,
    });
    const midSearched = makeShop({
      id: "shop_mid",
      shopName: "Boutique Recherchée",
      salesCount: 8,
      searchCount: 35,
      viewsCount: 90,
    });
    const topSeller = makeShop({
      id: "shop_top",
      shopName: "Leader Ventes Algérie",
      salesCount: 42,
      searchCount: 60,
      viewsCount: 220,
    });

    const ranked = rankPublicShops([lowActivity, topSeller, midSearched]);

    expect(ranked.map((s) => s.id)).toEqual(["shop_top", "shop_mid", "shop_low"]);
    expect(ranked.map((s) => s.rankPosition)).toEqual([1, 2, 3]);
    expect((ranked[0].popularityScore ?? 0)).toBeGreaterThan(ranked[1].popularityScore ?? 0);
    expect((ranked[1].popularityScore ?? 0)).toBeGreaterThan(ranked[2].popularityScore ?? 0);
  });

  it("ranks highly searched vendors above unsearched peers when sales are equal", () => {
    const quietShop = makeShop({
      id: "quiet",
      shopName: "Atelier Discret",
      salesCount: 5,
      searchCount: 1,
      viewsCount: 10,
    });
    const trendingShop = makeShop({
      id: "trending",
      shopName: "Atelier Tendance",
      salesCount: 5,
      searchCount: 40,
      viewsCount: 10,
    });

    const ranked = rankPublicShops([quietShop, trendingShop]);
    expect(ranked[0].id).toBe("trending");
    expect(ranked[0].rankPosition).toBe(1);
    expect(ranked[1].id).toBe("quiet");
    expect(ranked[1].rankPosition).toBe(2);
  });

  it("gives sales volume a higher marginal weight than raw views and clamps invalid negative signals", () => {
    const salesScore = computeShopPopularityScore({
      salesCount: 10,
      searchCount: 0,
      viewsCount: 0,
      followersCount: 0,
      rating: null,
      reviewsCount: 0,
      productsCount: 0,
      isVerified: false,
      sellerTrustScore: null,
    });

    const viewsScore = computeShopPopularityScore({
      salesCount: 0,
      searchCount: 0,
      viewsCount: 10,
      followersCount: 0,
      rating: null,
      reviewsCount: 0,
      productsCount: 0,
      isVerified: false,
      sellerTrustScore: null,
    });

    const negativeScore = computeShopPopularityScore({
      salesCount: -5,
      searchCount: -10,
      viewsCount: -20,
      followersCount: -3,
      rating: -4,
      reviewsCount: -1,
      productsCount: -2,
      isVerified: false,
      sellerTrustScore: -50,
    });

    expect(salesScore).toBeGreaterThan(viewsScore);
    expect(negativeScore).toBe(0);
  });
});
