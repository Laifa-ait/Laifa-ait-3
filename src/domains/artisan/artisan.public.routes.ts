import { Router, Response } from "express";
import { ArtisanServiceLayer } from "./artisan.service";
import { ArtisanOffersService } from "./services/artisanOffers.service";
import { safeLogger } from "../../utils/logger";
import { isValidArtisanDocId } from "./artisanValidation";
import {
  sanitizeQueryParam,
  scoreTradeMatch,
  tokenizeSearchQuery,
} from "./artisanSearchEngine";

export const artisanPublicRouter = Router();

/**
 * GET /api/v1/artisans/search/instant
 * Unified real-time search across trades, active offers, and approved artisans
 */
artisanPublicRouter.get("/artisans/search/instant", async (req, res: Response) => {
  try {
    const q = sanitizeQueryParam(req.query.q);
    const wilaya = sanitizeQueryParam(req.query.wilaya, 80);
    const commune = sanitizeQueryParam(req.query.commune, 80);
    const tradeId = sanitizeQueryParam(req.query.tradeId, 80);
    const parsedLimit = req.query.limit ? parseInt(String(req.query.limit), 10) : 5;
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(1, parsedLimit), 10) : 5;

    const queryTokens = tokenizeSearchQuery(q);

    const [allTrades, matchingOffers, matchingArtisans] = await Promise.all([
      ArtisanServiceLayer.getTrades(),
      ArtisanOffersService.listPublicOffers({
        q,
        wilaya,
        commune,
        tradeId,
        sort: "relevance",
        limit: 50,
      }),
      ArtisanServiceLayer.listApprovedArtisans({
        search: q,
        wilaya,
        commune,
        tradeId,
        limit: 50,
      }),
    ]);

    const matchingTrades =
      queryTokens.length > 0
        ? allTrades
            .map((trade) => ({ trade, score: scoreTradeMatch(trade, queryTokens) }))
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map((entry) => entry.trade)
        : allTrades.slice(0, limit);

    const lightweightOffers = matchingOffers.slice(0, limit).map((offer) => ({
      ...offer,
      images: [],
      coverImageUrl: offer.coverImageUrl?.startsWith("data:") ? "" : offer.coverImageUrl,
    }));

    return res.json({
      success: true,
      data: {
        query: q || "",
        trades: matchingTrades,
        offers: lightweightOffers,
        artisans: matchingArtisans.slice(0, limit),
        totalOffers: matchingOffers.length,
        totalArtisans: matchingArtisans.length,
      },
    });
  } catch (error) {
    safeLogger.error("[artisanPublicRouter] GET /artisans/search/instant failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors de la recherche instantanée" });
  }
});

/**
 * GET /api/v1/artisans
 */
artisanPublicRouter.get("/artisans", async (req, res: Response) => {
  try {
    const { tradeId, wilaya, commune, search, isAvailable, limit } = req.query;
    const parsedLimit = limit ? parseInt(String(limit), 10) : 50;

    const artisans = await ArtisanServiceLayer.listApprovedArtisans({
      tradeId: sanitizeQueryParam(tradeId, 80),
      wilaya: sanitizeQueryParam(wilaya, 80),
      commune: sanitizeQueryParam(commune, 80),
      search: sanitizeQueryParam(search),
      isAvailable: isAvailable === "true" ? true : isAvailable === "false" ? false : undefined,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 50,
    });

    return res.json({ success: true, data: artisans });
  } catch (error) {
    safeLogger.error("[artisanPublicRouter] GET /artisans failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors du chargement des artisans" });
  }
});

/**
 * GET /api/v1/artisans/trades
 */
artisanPublicRouter.get("/artisans/trades", async (_req, res: Response) => {
  try {
    const trades = await ArtisanServiceLayer.getTrades();
    return res.json({ success: true, data: trades });
  } catch (error) {
    safeLogger.error("[artisanPublicRouter] GET /artisans/trades failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors du chargement des métiers" });
  }
});

/**
 * GET /api/v1/artisans/profile/:id
 */
artisanPublicRouter.get("/artisans/profile/:id", async (req, res: Response) => {
  try {
    const { id } = req.params;

    if (!isValidArtisanDocId(id)) {
      return res.status(400).json({ error: "Identifiant d'artisan invalide" });
    }

    const artisan = await ArtisanServiceLayer.getArtisanById(id, true);

    if (!artisan) {
      return res.status(404).json({ error: "Artisan introuvable" });
    }

    return res.json({ success: true, data: artisan });
  } catch (error) {
    safeLogger.error("[artisanPublicRouter] GET /artisans/profile/:id failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors du chargement du profil artisan" });
  }
});

/**
 * GET /api/v1/artisans/:id/reviews
 */
artisanPublicRouter.get("/artisans/:id/reviews", async (req, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidArtisanDocId(id)) {
      return res.status(400).json({ error: "Identifiant d'artisan invalide" });
    }
    const reviews = await ArtisanServiceLayer.getArtisanReviews(id);
    return res.json({ success: true, data: reviews });
  } catch (error) {
    safeLogger.error("[artisanPublicRouter] GET /artisans/:id/reviews failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors du chargement des avis" });
  }
});
