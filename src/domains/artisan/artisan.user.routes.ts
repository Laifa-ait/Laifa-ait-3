import { Router, Response } from "express";
import { ArtisanServiceLayer } from "./artisan.service";
import { authenticateToken, AuthenticatedRequest } from "../../middlewares/auth";
import { safeLogger } from "../../utils/logger";

export const artisanUserRouter = Router();

/**
 * POST /api/v1/artisans/quote-request & /api/v1/artisans/requests
 * Requires authentication so every order/quote is reliably linked to a verified account & conversation.
 */
const handleQuoteRequest = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const clientId = req.user?.uid;
    if (!clientId) {
      return res.status(401).json({ error: "Connexion requise pour demander un devis." });
    }

    const clientEmail = req.user?.email || req.body.clientEmail || "";
    const {
      artisanId,
      offerId,
      offerTitle,
      offerImageUrl,
      clientName,
      clientPhone,
      tradeId,
      serviceTitle,
      title,
      description,
      wilaya,
      commune,
      address,
      urgency,
      preferredDate,
      estimatedBudget,
    } = req.body;

    if (!artisanId || !clientName || !wilaya || !commune || !description) {
      return res.status(400).json({
        error: "Veuillez fournir toutes les informations requises (artisan, nom, wilaya, commune, description).",
      });
    }

    const result = await ArtisanServiceLayer.submitQuoteRequest(clientId, clientEmail, {
      artisanId: String(artisanId),
      offerId: offerId ? String(offerId) : undefined,
      offerTitle: offerTitle ? String(offerTitle) : undefined,
      offerImageUrl: offerImageUrl ? String(offerImageUrl) : undefined,
      clientName: String(clientName),
      clientPhone: clientPhone ? String(clientPhone) : undefined,
      tradeId: tradeId ? String(tradeId) : "",
      serviceTitle: serviceTitle ? String(serviceTitle) : undefined,
      title: title ? String(title) : `Demande pour ${offerTitle || serviceTitle || "Prestation"}`,
      description: String(description),
      wilaya: String(wilaya),
      commune: String(commune),
      address: address ? String(address) : undefined,
      urgency: urgency === "urgent" || urgency === "flexible" ? urgency : "standard",
      preferredDate: preferredDate ? String(preferredDate) : undefined,
      estimatedBudget: estimatedBudget ? Number(estimatedBudget) : undefined,
    });

    if (!result.success || !result.request) {
      return res.status(400).json({ error: result.error || "Impossible d'enregistrer la demande" });
    }

    return res.status(201).json({
      success: true,
      data: result.request,
      message: "Votre demande de devis a été transmise à l'artisan avec succès.",
    });
  } catch (error) {
    safeLogger.error("[artisanUserRouter] POST /artisans/requests failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors de la création de la demande de devis" });
  }
};

artisanUserRouter.post("/artisans/quote-request", authenticateToken, handleQuoteRequest);
artisanUserRouter.post("/artisans/requests", authenticateToken, handleQuoteRequest);

/**
 * GET /api/v1/artisans/my-requests
 */
artisanUserRouter.get(
  "/artisans/my-requests",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });

      const requests = await ArtisanServiceLayer.getClientQuoteRequests(uid);
      return res.json({ success: true, data: requests });
    } catch (error) {
      safeLogger.error("[artisanUserRouter] GET /artisans/my-requests failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors du chargement de vos demandes de devis" });
    }
  }
);

/**
 * GET /api/v1/artisans/me/requests & /api/v1/artisans/quotes/my-quotes
 */
const handleGetArtisanRequests = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });

    const requests = await ArtisanServiceLayer.getArtisanQuoteRequests(uid);
    return res.json({ success: true, data: requests });
  } catch (error) {
    safeLogger.error("[artisanUserRouter] GET artisan requests failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors du chargement des demandes" });
  }
};

artisanUserRouter.get("/artisans/me/requests", authenticateToken, handleGetArtisanRequests);
artisanUserRouter.get("/artisans/quotes/my-quotes", authenticateToken, handleGetArtisanRequests);

/**
 * PUT /api/v1/artisans/me/requests/:id/status & PUT /api/v1/artisans/quotes/:id/status
 */
const handleUpdateRequestStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    const { id } = req.params;
    const {
      status,
      artisanResponse,
      artisanNotes,
      proposedPriceDzd,
      estimatedPrice,
      proposedDelay,
      declineReason,
    } = req.body;

    if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });

    const result = await ArtisanServiceLayer.updateQuoteRequestStatus(uid, id, status, {
      artisanResponse: artisanResponse ?? artisanNotes,
      proposedPriceDzd: proposedPriceDzd ?? estimatedPrice,
      proposedDelay,
      declineReason,
    });
    if (!result.success) {
      return res.status(400).json({ error: result.error || "Impossible de mettre à jour la demande" });
    }

    return res.json({
      success: true,
      data: result.request,
      message: "Demande mise à jour avec succès",
    });
  } catch (error) {
    safeLogger.error("[artisanUserRouter] update quote status failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors de la mise à jour de la demande" });
  }
};

artisanUserRouter.put("/artisans/me/requests/:id/status", authenticateToken, handleUpdateRequestStatus);
artisanUserRouter.put("/artisans/quotes/:id/status", authenticateToken, handleUpdateRequestStatus);

/**
 * POST /api/v1/artisans/:id/reviews
 */
artisanUserRouter.post(
  "/artisans/:id/reviews",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      const { id } = req.params;
      const { rating, comment, userName, serviceTitle, wilaya } = req.body;

      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      if (!rating || Number(rating) < 1 || Number(rating) > 5) {
        return res.status(400).json({ error: "La note doit être comprise entre 1 et 5." });
      }

      const result = await ArtisanServiceLayer.addReview({
        artisanId: id,
        userId: uid,
        userName: userName || req.user?.name || "Client vérifié",
        rating: Number(rating),
        comment: comment ? String(comment) : "",
        serviceTitle: serviceTitle ? String(serviceTitle) : undefined,
        wilaya: wilaya ? String(wilaya) : undefined,
      });

      if (!result.success || !result.review) {
        return res.status(400).json({ error: result.error || "Impossible de publier l'avis" });
      }

      return res.status(201).json({
        success: true,
        data: result.review,
        message: "Votre avis a été publié avec succès.",
      });
    } catch (error) {
      safeLogger.error("[artisanUserRouter] POST /artisans/:id/reviews failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de la publication de l'avis" });
    }
  }
);
