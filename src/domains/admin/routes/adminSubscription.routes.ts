import { Router, Response } from "express";
import { z } from "zod";
import { AuthenticatedRequest, authenticateToken, authorizeAdmin, require2FA } from "../../../middlewares/auth";
import { SAFE_RESOURCE_ID_REGEX } from "../../../middlewares/validation";
import { safeLogger } from "../../../utils/logger";
import {
  listAllPlans,
  upsertPlan,
  listSubscriptionRequests,
  requestPaymentInstructions,
  confirmPaymentReceived,
  grantSubscriptionTx,
  rejectSubscriptionRequest
} from "../services/adminSubscription.service";

const router = Router();
router.use(["/admin", "/api/v1/admin"], authenticateToken, authorizeAdmin);

const PlanLimitsSchema = z.object({
  maxPages: z.number().int().min(1).max(1000),
  maxCustomSections: z.number().int().min(1).max(500),
  customDomainAllowed: z.boolean(),
  tiktokAdsAllowed: z.boolean(),
  analyticsAdvanced: z.boolean(),
}).strict();

const UpsertPlanSchema = z.object({
  id: z.string().regex(SAFE_RESOURCE_ID_REGEX).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  price: z.number().finite().min(0).max(10_000_000).optional(),
  currency: z.enum(["DZD"]).optional(),
  durationDays: z.number().int().min(1).max(3650).optional(),
  features: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
  limits: PlanLimitsSchema.optional(),
  isActive: z.boolean().optional(),
}).strict();

const RequestPaymentSchema = z.object({
  accountHolder: z.string().trim().min(1).max(160),
  accountNumber: z.string().trim().max(80).optional(),
  bankName: z.string().trim().min(1).max(120),
  rib: z.string().trim().max(60).optional(),
  referenceCode: z.string().trim().min(1).max(80),
  amount: z.coerce.number().finite().positive().max(10_000_000),
  instructions: z.string().trim().max(1000).optional(),
}).strict();

const ConfirmPaymentSchema = z.object({
  confirmedAmount: z.coerce.number().finite().positive().max(10_000_000),
  notes: z.string().trim().max(1000).optional(),
}).strict();

const GrantSchema = z.object({
  notes: z.string().trim().max(1000).optional(),
}).strict();

const RejectSchema = z.object({
  reason: z.string().trim().min(1).max(1000).optional(),
}).strict();

function isValidId(id: string | undefined): id is string {
  return typeof id === "string" && SAFE_RESOURCE_ID_REGEX.test(id.trim());
}

router.get(["/admin/subscriptions/plans", "/api/v1/admin/subscriptions/plans"], async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const plans = await listAllPlans();
    return res.json({ success: true, data: plans });
  } catch (error) {
    safeLogger.error("[AdminSubscriptions] ❌ Error fetching plans", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur lors de la récupération des forfaits." });
  }
});

router.post(["/admin/subscriptions/plans", "/api/v1/admin/subscriptions/plans"], require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = UpsertPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Données de forfait invalides." });
    }
    const adminId = req.user?.uid || "admin";
    const planId = parsed.data.id || `plan_${Date.now()}`;
    const plan = await upsertPlan(planId, parsed.data, adminId);
    return res.json({ success: true, data: plan });
  } catch (error) {
    safeLogger.error("[AdminSubscriptions] ❌ Error creating plan", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur lors de la création du forfait." });
  }
});

router.put(["/admin/subscriptions/plans/:id", "/api/v1/admin/subscriptions/plans/:id"], require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: "Identifiant de forfait invalide." });
    const parsed = UpsertPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Données de forfait invalides." });
    }
    const adminId = req.user?.uid || "admin";
    const plan = await upsertPlan(id.trim(), parsed.data, adminId);
    return res.json({ success: true, data: plan });
  } catch (error) {
    safeLogger.error("[AdminSubscriptions] ❌ Error updating plan", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur lors de la mise à jour du forfait." });
  }
});

router.get(["/admin/subscriptions/requests", "/api/v1/admin/subscriptions/requests"], async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status.trim() : undefined;
    const requests = await listSubscriptionRequests(status);
    return res.json({ success: true, data: requests });
  } catch (error) {
    safeLogger.error("[AdminSubscriptions] ❌ Error fetching requests", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur lors de la récupération des demandes." });
  }
});

router.post(["/admin/subscriptions/requests/:id/request-payment", "/api/v1/admin/subscriptions/requests/:id/request-payment"], require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: "Identifiant de demande invalide." });
    const parsed = RequestPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Coordonnées bancaires, référence ou montant invalides." });
    }
    const adminId = req.user?.uid || "admin";
    const updated = await requestPaymentInstructions(
      id.trim(),
      {
        accountHolder: parsed.data.accountHolder,
        accountNumber: parsed.data.accountNumber || "",
        bankName: parsed.data.bankName,
        rib: parsed.data.rib || "",
        referenceCode: parsed.data.referenceCode,
        amount: parsed.data.amount,
        currency: "DZD",
        instructions: parsed.data.instructions || "Effectuez le virement bancaire et déclarez votre reçu."
      },
      adminId
    );
    return res.json({ success: true, data: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("introuvable")) return res.status(404).json({ error: msg });
    safeLogger.error("[AdminSubscriptions] ❌ Error requesting payment", { err: msg });
    return res.status(500).json({ error: "Erreur lors de l'envoi des instructions bancaires." });
  }
});

router.post(["/admin/subscriptions/requests/:id/confirm-payment", "/api/v1/admin/subscriptions/requests/:id/confirm-payment"], require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: "Identifiant de demande invalide." });
    const parsed = ConfirmPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Montant confirmé invalide." });
    }
    const adminId = req.user?.uid || "admin";
    const updated = await confirmPaymentReceived(id.trim(), parsed.data.confirmedAmount, adminId, parsed.data.notes);
    return res.json({ success: true, data: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("introuvable")) return res.status(404).json({ error: msg });
    safeLogger.error("[AdminSubscriptions] ❌ Error confirming payment", { err: msg });
    return res.status(500).json({ error: "Erreur lors de la confirmation du paiement." });
  }
});

router.post(["/admin/subscriptions/requests/:id/grant", "/api/v1/admin/subscriptions/requests/:id/grant"], require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: "Identifiant de demande invalide." });
    const parsed = GrantSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: "Paramètres invalides." });
    }
    const adminId = req.user?.uid || "admin";
    const result = await grantSubscriptionTx(id.trim(), adminId, parsed.data.notes);
    return res.json({
      success: true,
      message: "Abonnement accordé avec succès.",
      data: result
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Erreur lors de l'accord de l'abonnement.";
    safeLogger.error("[AdminSubscriptions] ❌ Error granting subscription", { err: msg });
    return res.status(400).json({ error: msg });
  }
});

router.post(["/admin/subscriptions/requests/:id/reject", "/api/v1/admin/subscriptions/requests/:id/reject"], require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ error: "Identifiant de demande invalide." });
    const parsed = RejectSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: "Motif invalide." });
    }
    const adminId = req.user?.uid || "admin";
    const updated = await rejectSubscriptionRequest(id.trim(), parsed.data.reason || "Dossier non validé", adminId);
    return res.json({ success: true, data: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("introuvable")) return res.status(404).json({ error: msg });
    safeLogger.error("[AdminSubscriptions] ❌ Error rejecting request", { err: msg });
    return res.status(500).json({ error: "Erreur lors du rejet de la demande." });
  }
});

export default router;
