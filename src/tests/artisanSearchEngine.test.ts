import { describe, it, expect } from "vitest";
import {
  normalizeSearchText,
  sanitizeQueryParam,
  scoreArtisanMatch,
  scoreOfferMatch,
  scoreTradeMatch,
  tokenizeSearchQuery,
} from "../domains/artisan/artisanSearchEngine";
import { ArtisanOffer } from "../types/artisanOffers";
import { ArtisanProfile, ArtisanTrade } from "../types/artisan";

const SAMPLE_OFFER: ArtisanOffer = {
  id: "offer-elec-alger",
  artisanId: "art-laifa",
  ownerId: "uid-laifa",
  artisanName: "Laifa ait",
  artisanVerified: true,
  artisanRating: 4.9,
  artisanReviewCount: 12,
  artisanYearsExp: 8,
  title: "Installation bâtiment",
  tradeId: "electricite",
  tradeName: "Électricité du Bâtiment",
  description: "Installation tableau électrique, câblage complet et mise aux normes.",
  includedItems: ["Tableau électrique", "Disjoncteur différentiel"],
  images: [],
  coverImageUrl: "",
  pricingType: "a_partir_de",
  priceDzd: 4500,
  wilaya: "Alger",
  wilayaCode: "16",
  communes: ["Bab Ezzouar", "Hydra"],
  interventionDelay: "Sous 24h",
  isAvailable: true,
  status: "active",
  viewsCount: 10,
  quoteRequestsCount: 2,
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
};

const SAMPLE_OFFER_DESC_ONLY: ArtisanOffer = {
  ...SAMPLE_OFFER,
  id: "offer-renovation",
  title: "Rénovation appartement clé en main",
  tradeId: "maconnerie",
  tradeName: "Maçonnerie & Rénovation",
  description: "Inclut peinture, carrelage et remise en état électricité sur Alger.",
};

const SAMPLE_ARTISAN: ArtisanProfile = {
  id: "art-laifa",
  userId: "uid-laifa",
  email: "laifa@example.com",
  fullName: "Laifa ait",
  professionalName: "Laifa Élec Pro",
  phone: "0550112233",
  bio: "Électricien certifié bâtiment et dépannage rapide",
  tradeId: "electricite",
  tradeName: "Électricité du Bâtiment",
  specialties: ["Tableau électrique", "Dépannage court-circuit"],
  services: [],
  portfolio: [],
  yearsOfExperience: 8,
  wilaya: "Alger",
  wilayaCode: "16",
  commune: "Bab Ezzouar",
  isAvailable: true,
  status: "approved",
  rating: 4.9,
  reviewCount: 12,
  viewsCount: 20,
  quoteRequestsCount: 3,
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
};

const SAMPLE_TRADE: ArtisanTrade = {
  id: "electricite",
  name: "Électricité du Bâtiment",
  slug: "electricite",
  icon: "Zap",
  description: "Installation électrique et dépannage",
  specialties: ["Tableau électrique", "Éclairage"],
  active: true,
};

describe("artisanSearchEngine", () => {
  it("normalizes accents, case, punctuation, and extra whitespace", () => {
    expect(normalizeSearchText("  Électricité  du Bâtiment! ")).toBe("electricite du batiment!");
    expect(normalizeSearchText("Bab-Ezzouar / Alger")).toBe("bab ezzouar alger");
  });

  it("caps query length and deduplicates tokens up to max 8", () => {
    const longQuery = "a ".repeat(100);
    expect(sanitizeQueryParam(longQuery)?.length).toBeLessThanOrEqual(120);
    expect(tokenizeSearchQuery("electricite alger electricite")).toEqual(["electricite", "alger"]);
    expect(tokenizeSearchQuery("un deux trois quatre cinq six sept huit neuf dix")).toHaveLength(8);
  });

  it("matches multi-word cross-field offer queries (trade + wilaya, commune, included items)", () => {
    expect(scoreOfferMatch(SAMPLE_OFFER, tokenizeSearchQuery("electricite alger"))).toBeGreaterThan(0);
    expect(scoreOfferMatch(SAMPLE_OFFER, tokenizeSearchQuery("batiment bab ezzouar"))).toBeGreaterThan(0);
    expect(scoreOfferMatch(SAMPLE_OFFER, tokenizeSearchQuery("disjoncteur alger"))).toBeGreaterThan(0);
    expect(scoreOfferMatch(SAMPLE_OFFER, tokenizeSearchQuery("electricite oran"))).toBe(0);
  });

  it("ranks direct trade/title matches above description-only matches", () => {
    const tokens = tokenizeSearchQuery("electricite alger");
    const primaryScore = scoreOfferMatch(SAMPLE_OFFER, tokens);
    const descOnlyScore = scoreOfferMatch(SAMPLE_OFFER_DESC_ONLY, tokens);
    expect(primaryScore).toBeGreaterThan(descOnlyScore);
    expect(descOnlyScore).toBeGreaterThan(0);
  });

  it("matches approved artisans accent-insensitively across name, trade, specialties, and location", () => {
    expect(scoreArtisanMatch(SAMPLE_ARTISAN, tokenizeSearchQuery("electricite"))).toBeGreaterThan(0);
    expect(scoreArtisanMatch(SAMPLE_ARTISAN, tokenizeSearchQuery("laifa alger"))).toBeGreaterThan(0);
    expect(scoreArtisanMatch(SAMPLE_ARTISAN, tokenizeSearchQuery("court circuit"))).toBeGreaterThan(0);
    expect(scoreArtisanMatch(SAMPLE_ARTISAN, tokenizeSearchQuery("plomberie"))).toBe(0);
  });

  it("handles missing/undefined optional artisan fields safely without throwing", () => {
    const sparseArtisan = {
      ...SAMPLE_ARTISAN,
      professionalName: undefined,
      bio: undefined as unknown as string,
      specialties: undefined as unknown as string[],
      commune: undefined as unknown as string,
    };
    expect(scoreArtisanMatch(sparseArtisan, tokenizeSearchQuery("laifa alger"))).toBeGreaterThan(0);
  });

  it("matches trades accent-insensitively across name, slug, and specialties", () => {
    expect(scoreTradeMatch(SAMPLE_TRADE, tokenizeSearchQuery("elec"))).toBeGreaterThan(0);
    expect(scoreTradeMatch(SAMPLE_TRADE, tokenizeSearchQuery("eclairage"))).toBeGreaterThan(0);
    expect(scoreTradeMatch(SAMPLE_TRADE, tokenizeSearchQuery("plomberie"))).toBe(0);
  });
});
