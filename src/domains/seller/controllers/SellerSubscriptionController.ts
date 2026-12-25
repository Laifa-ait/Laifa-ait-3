import { Router, Response } from "express";
import { authenticateToken, authorizeSeller, AuthenticatedRequest } from "../../../middlewares/auth";
import { safeLogger } from "../../../utils/logger";
import {
  getSellerSubscriptionStatus,
  getPublicPlans,
  createSubscriptionRequest,
  declarePayment,
  getSellerRequestHistory
} from "../services/sellerSubscription.service";
import { db } from "../../../config/firebase-admin";

const router = Router();

// Obtenir le statut d'abonnement du vendeur connecté et ses limites
router.get(
  "/api/v1/seller/subscription/status",
  authenticateToken,
  authorizeSeller,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) {
        return res.status(401).json({ error: "Authentification requise." });
      }
      const status = await getSellerSubscriptionStatus(sellerId);
      return res.json({ success: true, data: status });
    } catch (error) {
      safeLogger.error("[SellerSubscriptionController] ❌ Error fetching status", { err: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ error: "Erreur lors de la récupération du statut d'abonnement." });
    }
  }
);

// Obtenir les forfaits mensuels et annuels disponibles pour souscription
router.get(
  "/api/v1/seller/subscription/plans",
  authenticateToken,
  authorizeSeller,
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const plans = await getPublicPlans();
      return res.json({ success: true, data: plans });
    } catch (error) {
      safeLogger.error("[SellerSubscriptionController] ❌ Error fetching plans", { err: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ error: "Erreur lors de la récupération des forfaits disponibles." });
    }
  }
);

// Demander un abonnement Studio (mensuel ou annuel)
router.post(
  "/api/v1/seller/subscription/request",
  authenticateToken,
  authorizeSeller,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Authentification requise." });
      const planId = typeof req.body?.planId === "string" ? req.body.planId.trim() : "";
      if (!planId) return res.status(400).json({ error: "Identifiant de forfait requis." });

      let shopName = "Boutique Olmart";
      try {
        const userSnap = await db.collection("users").doc(sellerId).get();
        const userData = userSnap.data() as { shopName?: string; storeName?: string; displayName?: string } | undefined;
        shopName = userData?.shopName || userData?.storeName || userData?.displayName || shopName;
      } catch {
        // Fallback to default label if profile read fails
      }

      const result = await createSubscriptionRequest(sellerId, planId, shopName, req.user?.email || "");
      return res.json({
        success: true,
        message: "Votre demande d'abonnement Studio a été enregistrée.",
        data: result
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur lors de la création de la demande d'abonnement.";
      return res.status(400).json({ error: msg });
    }
  }
);

// Historique des demandes de souscription
router.get(
  "/api/v1/seller/subscription/history",
  authenticateToken,
  authorizeSeller,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) {
        return res.status(401).json({ error: "Authentification requise." });
      }
      const history = await getSellerRequestHistory(sellerId);
      return res.json({ success: true, data: history });
    } catch (error) {
      safeLogger.error("[SellerSubscriptionController] ❌ Error fetching history", { err: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ error: "Erreur lors de la récupération de l'historique." });
    }
  }
);

// Déclaration de paiement par virement / BaridiMob avec validation IDOR et HTTPS
router.post(
  "/api/v1/seller/subscription/declare-payment",
  authenticateToken,
  authorizeSeller,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sellerId = req.user?.uid;
      if (!sellerId) return res.status(401).json({ error: "Authentification requise." });

      const { requestId, transactionReference, paymentDate, proofFileUrl, receiptNote } = req.body || {};
      if (typeof proofFileUrl === "string" && proofFileUrl.trim() !== "") {
        try {
          const parsed = new URL(proofFileUrl.trim());
          if (parsed.protocol !== "https:") {
            return res.status(400).json({ error: "L'URL du justificatif doit utiliser le protocole HTTPS." });
          }
        } catch {
          return res.status(400).json({ error: "L'URL du justificatif doit utiliser le protocole HTTPS." });
        }
      }

      if (!requestId || typeof requestId !== "string" || !requestId.trim()) {
        return res.status(404).json({ error: "Demande introuvable." });
      }
      if (typeof transactionReference !== "string" || transactionReference.trim().length < 2) {
        return res.status(400).json({ error: "Référence de transaction requise." });
      }
      if (typeof paymentDate !== "string" || !paymentDate.trim()) {
        return res.status(400).json({ error: "Date de paiement requise." });
      }

      const updated = await declarePayment(sellerId, {
        requestId: requestId.trim(),
        transactionReference: transactionReference.trim(),
        paymentDate: paymentDate.trim(),
        proofFileUrl: typeof proofFileUrl === "string" ? proofFileUrl : undefined,
        receiptNote: typeof receiptNote === "string" ? receiptNote : undefined,
      });
      return res.json({
        success: true,
        message: "Votre justificatif de paiement a été transmis pour vérification.",
        data: updated,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur lors du traitement.";
      if (msg.includes("introuvable")) return res.status(404).json({ error: msg });
      return res.status(400).json({ error: msg });
    }
  }
);

export default router;
