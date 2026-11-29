import { Router, Response } from "express";
import { ArtisanServiceLayer } from "./artisan.service";
import { authenticateToken, AuthenticatedRequest } from "../../middlewares/auth";
import { safeLogger } from "../../utils/logger";
import { isValidArtisanDocId } from "./artisanValidation";

export const artisanProfileRouter = Router();

/**
 * POST /api/v1/artisans/apply
 */
artisanProfileRouter.post(
  "/artisans/apply",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || "";
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });

      const {
        fullName,
        professionalName,
        phone,
        whatsapp,
        bio,
        tradeId,
        tradeName,
        specialties,
        yearsOfExperience,
        wilaya,
        wilayaCode,
        commune,
        serviceArea,
        address,
        documents,
      } = req.body;

      if (!fullName || !phone || !tradeId || !tradeName || !wilaya || !commune) {
        return res.status(400).json({
          error: "Veuillez remplir tous les champs obligatoires (nom, téléphone, métier, wilaya, commune).",
        });
      }

      const result = await ArtisanServiceLayer.applyArtisan(uid, email, {
        fullName: String(fullName),
        professionalName: professionalName ? String(professionalName) : undefined,
        phone: String(phone),
        whatsapp: whatsapp ? String(whatsapp) : undefined,
        bio: bio ? String(bio) : "",
        tradeId: String(tradeId),
        tradeName: String(tradeName),
        specialties: Array.isArray(specialties) ? specialties : [],
        yearsOfExperience: parseInt(String(yearsOfExperience || 1), 10),
        wilaya: String(wilaya),
        wilayaCode: String(wilayaCode || "16"),
        commune: String(commune),
        serviceArea: Array.isArray(serviceArea) ? serviceArea : [String(commune)],
        address: address ? String(address) : "",
        documents: Array.isArray(documents) ? documents : [],
      });

      if (!result.success || !result.profile) {
        return res.status(400).json({ error: result.error || "Candidature invalide" });
      }

      return res.status(201).json({
        success: true,
        data: result.profile,
        message: "Votre candidature d'artisan a été soumise avec succès.",
      });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] POST /artisans/apply failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de la soumission de la candidature" });
    }
  }
);

/**
 * GET /api/v1/artisans/me
 */
artisanProfileRouter.get(
  "/artisans/me",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      const profile = await ArtisanServiceLayer.getArtisanByUserId(uid);
      return res.json({ success: true, data: profile });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] GET /artisans/me failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors du chargement de votre profil artisan" });
    }
  }
);

/**
 * PUT /api/v1/artisans/me & PUT /api/v1/artisans/profile
 */
const handleUpdateProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });

    const result = await ArtisanServiceLayer.updateMyProfile(uid, req.body);
    if (!result.success || !result.profile) {
      const code = result.error?.includes("introuvable") ? 404 : 400;
      return res.status(code).json({ error: result.error || "Impossible de mettre à jour le profil" });
    }

    return res.json({
      success: true,
      data: result.profile,
      message: "Profil mis à jour avec succès",
    });
  } catch (error) {
    safeLogger.error("[artisanProfileRouter] PUT /artisans/me failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return res.status(500).json({ error: "Erreur lors de la mise à jour du profil" });
  }
};

artisanProfileRouter.put("/artisans/me", authenticateToken, handleUpdateProfile);
artisanProfileRouter.put("/artisans/profile", authenticateToken, handleUpdateProfile);

/**
 * POST /api/v1/artisans/me/services
 */
artisanProfileRouter.post(
  "/artisans/me/services",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      const result = await ArtisanServiceLayer.addService(uid, req.body);
      if (!result.success || !result.service) {
        return res.status(400).json({ error: result.error || "Impossible d'ajouter le service" });
      }
      return res.status(201).json({ success: true, data: result.service });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] POST /artisans/me/services failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de l'ajout du service" });
    }
  }
);

/**
 * PUT /api/v1/artisans/me/services/:serviceId
 */
artisanProfileRouter.put(
  "/artisans/me/services/:serviceId",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      if (!isValidArtisanDocId(req.params.serviceId)) {
        return res.status(400).json({ error: "Identifiant de service invalide" });
      }
      const result = await ArtisanServiceLayer.updateService(uid, req.params.serviceId, req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error || "Impossible de modifier le service" });
      }
      return res.json({ success: true, message: "Service mis à jour" });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] PUT /artisans/me/services/:serviceId failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de la modification du service" });
    }
  }
);

/**
 * DELETE /api/v1/artisans/me/services/:serviceId
 */
artisanProfileRouter.delete(
  "/artisans/me/services/:serviceId",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      if (!isValidArtisanDocId(req.params.serviceId)) {
        return res.status(400).json({ error: "Identifiant de service invalide" });
      }
      const result = await ArtisanServiceLayer.deleteService(uid, req.params.serviceId);
      if (!result.success) {
        return res.status(400).json({ error: result.error || "Impossible de supprimer le service" });
      }
      return res.json({ success: true, message: "Service supprimé" });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] DELETE /artisans/me/services/:serviceId failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de la suppression du service" });
    }
  }
);

/**
 * POST /api/v1/artisans/me/portfolio
 */
artisanProfileRouter.post(
  "/artisans/me/portfolio",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      const result = await ArtisanServiceLayer.addPortfolioItem(uid, req.body);
      if (!result.success || !result.item) {
        return res.status(400).json({ error: result.error || "Impossible d'ajouter la réalisation" });
      }
      return res.status(201).json({ success: true, data: result.item });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] POST /artisans/me/portfolio failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de l'ajout de la réalisation" });
    }
  }
);

/**
 * DELETE /api/v1/artisans/me/portfolio/:itemId
 */
artisanProfileRouter.delete(
  "/artisans/me/portfolio/:itemId",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Utilisateur non authentifié" });
      if (!isValidArtisanDocId(req.params.itemId)) {
        return res.status(400).json({ error: "Identifiant de réalisation invalide" });
      }
      const result = await ArtisanServiceLayer.deletePortfolioItem(uid, req.params.itemId);
      if (!result.success) {
        return res.status(400).json({ error: result.error || "Impossible de supprimer la réalisation" });
      }
      return res.json({ success: true, message: "Réalisation supprimée" });
    } catch (error) {
      safeLogger.error("[artisanProfileRouter] DELETE /artisans/me/portfolio/:itemId failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return res.status(500).json({ error: "Erreur lors de la suppression de la réalisation" });
    }
  }
);
