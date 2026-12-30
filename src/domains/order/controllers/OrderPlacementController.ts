import { Response, Router } from "express";
import crypto from "crypto";
import { db } from "../../../config/firebase-admin";
import { optionalAuthenticateToken, AuthenticatedRequest } from "../../../middlewares/auth";
import { validateRequest } from "../../../middlewares/validation";
import { strictLimiter } from "../../../middlewares/rateLimiters";
import { placeOrderSchema } from "../../../utils/validation";
import { safeLogger } from "../../../utils/logger";
import { OrderPlacementService } from "../services/orderPlacement.service";
import { OrderPostPlacementService } from "../services/orderPostPlacement.service";
import { couponValidationRouter } from "./CouponValidationController";

const router = Router();

// Mount coupon validation
router.use(couponValidationRouter);

// Place order endpoint
router.post(
  "/place-order",
  strictLimiter,
  optionalAuthenticateToken,
  validateRequest(placeOrderSchema),
  async (req: AuthenticatedRequest, res: Response) => {
    const {
      cart,
      shippingAddress,
      billingAddress,
      couponCode,
      deliveryMethod,
      idempotencyKey,
      negotiationConversationId,
      negotiationOfferId,
    } = req.body;
    const isGuest = !req.user;

    // Deterministic guest fingerprint based on validated recipient details (phone + name + wilaya)
    const guestFingerprint = isGuest && shippingAddress
      ? crypto
          .createHash("sha256")
          .update(`${shippingAddress.phone || ""}:${(shippingAddress.fullName || "").trim().toLowerCase()}:${shippingAddress.wilaya || ""}`)
          .digest("hex")
      : null;

    // Check if client provided guest claim cookie from earlier session to preserve guest identity on retry
    let guestUserId: string | null = null;
    let guestRecoveryToken: string | null = null;
    if (isGuest) {
      const claimCookie = req.cookies?.olmart_guest_claim_token;
      if (typeof claimCookie === "string" && claimCookie.includes(":")) {
        const [cUid, cToken] = claimCookie.split(":");
        if (cUid && cToken && cUid.startsWith("guest_") && cToken.length >= 32) {
          guestUserId = cUid;
          guestRecoveryToken = cToken;
        }
      }
      if (!guestUserId) {
        guestUserId = `guest_${Date.now()}_${crypto.randomBytes(8).toString("hex")}`;
        guestRecoveryToken = crypto.randomBytes(32).toString("hex");
      }
    }

    const userId = req.user ? req.user.uid : (guestUserId as string);
    const guestTokenHash = guestRecoveryToken
      ? crypto.createHash("sha256").update(guestRecoveryToken).digest("hex")
      : null;

    if (idempotencyKey) {
      try {
        const scopedKey = `${userId}_${idempotencyKey}`;
        const keyRef = db.collection("idempotency_keys").doc(scopedKey);
        const keySnap = await keyRef.get();
        if (keySnap.exists) {
          const keyData = keySnap.data();
          const isOwner =
            (!isGuest && !keyData?.isGuest && keyData?.userId === userId) ||
            (isGuest && keyData?.isGuest === true && (
              (guestFingerprint && keyData?.guestFingerprint && keyData?.guestFingerprint === guestFingerprint) ||
              (guestTokenHash && keyData?.guestTokenHash && keyData?.guestTokenHash === guestTokenHash) ||
              (!keyData?.guestFingerprint && !keyData?.guestTokenHash)
            ));

          if (!isOwner) {
            safeLogger.warn("[Security Alert] ⚠️ Idempotency key ownership mismatch", {
              idempotencyKey,
              attemptedBy: userId,
              keyOwner: keyData?.userId,
              isGuest,
            });
            return res.status(409).json({
              error: "Conflit sur la clé d'idempotence: cette clé appartient à un autre utilisateur.",
            });
          }

          return res.json({
            success: true,
            orderId: keyData?.orderId,
            parentOrderId: keyData?.parentOrderId || keyData?.orderId,
            parcelCount: typeof keyData?.parcelCount === "number" ? keyData.parcelCount : 1,
            subOrders: Array.isArray(keyData?.subOrders) ? keyData.subOrders : [],
            grandTotal: typeof keyData?.total === "number" ? keyData.total : 0,
            codAmount: typeof keyData?.codAmount === "number" ? keyData.codAmount : (typeof keyData?.total === "number" ? keyData.total : 0),
            status: "already_processed",
            message: "Commande déjà traitée",
          });
        }
      } catch (e) {
        safeLogger.error("Error reading idempotency_keys collection, falling back", {
          err: e instanceof Error ? e.message : String(e),
        });
      }

      const existingOrder = await db
        .collection("orders")
        .where("idempotencyKey", "==", idempotencyKey)
        .where("userId", "==", userId)
        .limit(1)
        .get();

      if (!existingOrder.empty) {
        const existingDoc = existingOrder.docs[0];
        const existingData = existingDoc.data();
        return res.json({
          success: true,
          orderId: existingDoc.id,
          parentOrderId: existingData?.parentOrderId || existingDoc.id,
          parcelCount: typeof existingData?.parcelCount === "number" ? existingData.parcelCount : 1,
          subOrders: [],
          status: "already_processed",
          message: "Commande déjà traitée",
        });
      }
    }

    try {
      const result = await OrderPlacementService.executeOrderPlacement({
        cart,
        shippingAddress,
        billingAddress,
        couponCode,
        deliveryMethod,
        idempotencyKey,
        negotiationConversationId,
        negotiationOfferId,
        userId,
        isGuest,
        guestRecoveryToken,
        guestTokenHash,
        guestFingerprint,
      });

      if (result.alreadyProcessed) {
        return res.json({
          success: true,
          orderId: result.orderId,
          parentOrderId: result.parentOrderId,
          parcelCount: result.parcelCount,
          subOrders: result.subOrders,
          grandTotal: result.total || 0,
          codAmount: result.codAmount || result.total || 0,
          status: "already_processed",
          message: "Commande déjà traitée",
        });
      }

      OrderPostPlacementService.dispatchPostPlacementTasks({
        result,
        shippingEmail: shippingAddress.email || "",
        shippingFullName: shippingAddress.fullName || shippingAddress.name || "",
      });

      if (isGuest && guestRecoveryToken) {
        res.cookie("olmart_guest_claim_token", `${userId}:${guestRecoveryToken}`, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 7 * 24 * 60 * 60 * 1000,
          path: "/",
        });
      }

      res.json({
        success: true,
        orderId: result.orderId,
        parentOrderId: result.parentOrderId,
        parcelCount: result.parcelCount,
        subOrders: result.subOrders,
        grandTotal: result.total,
        codAmount: result.codAmount,
        guestUserId: isGuest ? userId : undefined,
        guestRecoveryToken: isGuest && guestRecoveryToken ? guestRecoveryToken : undefined,
      });
    } catch (error: unknown) {
      safeLogger.error("Place order err", { err: error instanceof Error ? error.message : String(error) });
      const errObj = error as { code?: string; message?: string };
      if (errObj.code === "PRICE_CONFLICT") {
        return res.status(409).json({ error: errObj.message });
      }
      const rawMessage =
        error instanceof Error ? error.message : typeof errObj.message === "string" ? errObj.message : "";
      if (errObj.code === "MIN_ORDER_AMOUNT_NOT_MET" || errObj.code === "COD_DISABLED_BY_SELLER") {
        return res.status(400).json({ error: rawMessage, code: errObj.code });
      }

      const isKnownDomainError =
        rawMessage.startsWith("Panier vide") ||
        rawMessage.includes("introuvable") ||
        rawMessage.includes("fermé") ||
        rawMessage.includes("non autorisé") ||
        rawMessage.includes("invalide") ||
        rawMessage.includes("disponible à l'achat") ||
        rawMessage.includes("Stock insuffisant") ||
        rawMessage.includes("Conflit") ||
        rawMessage.includes("mis à jour") ||
        rawMessage.includes("négoci") ||
        rawMessage.includes("expir");

      if (isKnownDomainError) {
        return res.status(400).json({ error: rawMessage });
      }

      return res.status(500).json({
        error: "Une erreur interne est survenue lors du traitement de la commande. Veuillez réessayer ultérieurement.",
      });
    }
  }
);

export default router;
