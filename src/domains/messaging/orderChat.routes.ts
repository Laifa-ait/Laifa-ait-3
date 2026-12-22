import { Router, Response } from "express";
import { db, admin } from "../../config/firebase-admin";
import { authenticateToken, AuthenticatedRequest } from "../../middlewares/auth";
import { chatLimiter, strictLimiter } from "../../middlewares/rateLimiters";
import { SAFE_RESOURCE_ID_REGEX } from "../../middlewares/validation";
import { safeLogger } from "../../utils/logger";
import { MessageModerationService } from "./services/MessageModerationService";

const router = Router();
const MAX_DATA_IMAGE_CHARS = 1_400_000; // ~1 MB base64 cap
const RASTER_DATA_IMAGE_REGEX = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

function isOrderSeller(orderData: Record<string, unknown>, uid: string): boolean {
  if (!uid) return false;
  if (orderData.sellerId === uid) return true;
  return Array.isArray(orderData.sellerIds) && orderData.sellerIds.includes(uid);
}

function getPrimarySellerId(orderData: Record<string, unknown>): string {
  if (typeof orderData.sellerId === "string" && orderData.sellerId) return orderData.sellerId;
  if (Array.isArray(orderData.sellerIds) && typeof orderData.sellerIds[0] === "string") return orderData.sellerIds[0];
  return "";
}

router.post("/api/v1/messages/send", authenticateToken, chatLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const { orderId, text, imageUrl } = req.body;
  const senderId = req.user?.uid || "";

  if (!orderId || typeof orderId !== "string" || !SAFE_RESOURCE_ID_REGEX.test(orderId.trim()) || (!text && !imageUrl)) {
    return res.status(400).json({ error: "Champs requis manquants ou identifiant invalide" });
  }
  if (text && typeof text === "string" && text.length > 2000) {
    return res.status(400).json({ error: "Message trop long (maximum 2000 caractères)" });
  }

  try {
    const cleanOrderId = orderId.trim();
    const orderRef = db.collection("orders").doc(cleanOrderId);
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists) return res.status(404).json({ error: "Order not found" });

    const orderData = (orderSnap.data() || {}) as Record<string, unknown>;
    const buyerId = (orderData.userId || orderData.buyerId) as string | undefined;
    const senderIsSeller = isOrderSeller(orderData, senderId);
    if (senderId !== buyerId && !senderIsSeller) {
      return res.status(403).json({ error: "Not a participant" });
    }

    const recipientId = senderId === buyerId ? getPrimarySellerId(orderData) : buyerId;
    const moderation =
      typeof text === "string"
        ? MessageModerationService.moderateText(text)
        : { cleanText: "", violationDetected: false, violationReasons: [] as string[] };
    const secureText = moderation.cleanText.trim();
    const violationDetected = moderation.violationDetected;

    const messageObj: Record<string, unknown> = {
      orderId: cleanOrderId,
      senderId,
      recipientId,
      text: secureText,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      violation: violationDetected,
      read: false,
    };

    if (imageUrl) {
      if (typeof imageUrl !== "string") return res.status(400).json({ error: "Format d'image invalide" });
      const trimmedUrl = imageUrl.trim();
      const isStorageUrl =
        trimmedUrl.startsWith("https://firebasestorage.googleapis.com/") ||
        trimmedUrl.startsWith("https://storage.googleapis.com/");
      const isSafeRasterDataUrl =
        trimmedUrl.length <= MAX_DATA_IMAGE_CHARS && RASTER_DATA_IMAGE_REGEX.test(trimmedUrl);
      if (!isStorageUrl && !isSafeRasterDataUrl) {
        return res.status(400).json({
          error: "Image non autorisée : utilisez un format raster (JPEG/PNG/WEBP <= 1 Mo) ou le stockage sécurisé Olmart",
        });
      }
      messageObj.imageUrl = trimmedUrl;
    }

    await orderRef.collection("messages").add(messageObj);
    if (violationDetected) {
      void MessageModerationService.recordDlpAlert(
        senderId,
        cleanOrderId,
        typeof text === "string" ? text.slice(0, 2000) : "",
        moderation.violationReasons
      );
    }

    const isSenderBuyer = senderId === buyerId;
    await orderRef.update({
      lastMessageText: imageUrl ? "[Image]" : secureText,
      lastMessageAt: admin.firestore.FieldValue.serverTimestamp(),
      lastMessageSenderId: senderId,
      unreadBuyerMessages: !isSenderBuyer,
      unreadSellerMessages: isSenderBuyer,
    });

    await db.collection("user_notifications").add({
      recipientId,
      title: { fr: "Nouveau message", ar: "رسالة جديدة", en: "New message" },
      message: {
        fr: `Vous avez reçu un nouveau message pour la commande #${cleanOrderId.substring(0, 8)}.`,
        ar: `تلقيت رسالة جديدة للطلب #${cleanOrderId.substring(0, 8)}.`,
        en: `You received a new message for order #${cleanOrderId.substring(0, 8)}.`,
      },
      type: "new_message",
      orderId: cleanOrderId,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.json({ success: true, masked: violationDetected, deliveredText: secureText });
  } catch (error: unknown) {
    safeLogger.error("[orderChat] POST /api/v1/messages/send error", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur interne lors de l'envoi du message" });
  }
});

router.post("/api/v1/messages/mark-read", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { orderId } = req.body;
  const userId = req.user?.uid || "";
  if (!orderId || typeof orderId !== "string" || !SAFE_RESOURCE_ID_REGEX.test(orderId.trim())) {
    return res.status(400).json({ error: "Missing or invalid orderId" });
  }
  try {
    const orderRef = db.collection("orders").doc(orderId.trim());
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists) return res.status(404).json({ error: "Order not found" });

    const orderData = (orderSnap.data() || {}) as Record<string, unknown>;
    const buyerId = orderData.userId || orderData.buyerId;
    if (userId !== buyerId && !isOrderSeller(orderData, userId)) {
      return res.status(403).json({ error: "Not an order participant" });
    }

    await orderRef.update({ [userId === buyerId ? "unreadBuyerMessages" : "unreadSellerMessages"]: false });
    const unreadSnap = await orderRef.collection("messages").where("senderId", "!=", userId).where("read", "==", false).limit(200).get();
    if (!unreadSnap.empty) {
      const batch = db.batch();
      unreadSnap.docs.forEach((d) => batch.update(d.ref, { read: true, readAt: admin.firestore.FieldValue.serverTimestamp() }));
      await batch.commit();
    }
    return res.json({ success: true });
  } catch (error: unknown) {
    safeLogger.error("[orderChat] POST /api/v1/messages/mark-read error", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur interne lors de la mise à jour des messages" });
  }
});

router.post("/api/v1/messages/report", authenticateToken, strictLimiter, async (req: AuthenticatedRequest, res: Response) => {
  const { orderId, messageId, reason } = req.body;
  const reporterId = req.user?.uid || "";
  const isAdmin = req.user?.role === "admin" || req.user?.role === "superadmin";
  if (!orderId || typeof orderId !== "string" || !SAFE_RESOURCE_ID_REGEX.test(orderId.trim()) || !messageId || typeof messageId !== "string" || !SAFE_RESOURCE_ID_REGEX.test(messageId.trim())) {
    return res.status(400).json({ error: "Missing or invalid orderId or messageId" });
  }
  try {
    const cleanOrderId = orderId.trim();
    const cleanMessageId = messageId.trim();
    const orderSnap = await db.collection("orders").doc(cleanOrderId).get();
    if (!orderSnap.exists) return res.status(404).json({ error: "Order not found" });

    const orderData = (orderSnap.data() || {}) as Record<string, unknown>;
    const buyerId = orderData.userId || orderData.buyerId;
    if (!isAdmin && reporterId !== buyerId && !isOrderSeller(orderData, reporterId)) {
      return res.status(403).json({ error: "Accès refusé : vous n'êtes pas participant de cette commande." });
    }

    const messageRef = db.collection("orders").doc(cleanOrderId).collection("messages").doc(cleanMessageId);
    const messageSnap = await messageRef.get();
    if (!messageSnap.exists) return res.status(404).json({ error: "Message not found" });

    const msgData = messageSnap.data() || {};
    if (Array.isArray(msgData.reportedBy) && msgData.reportedBy.includes(reporterId)) {
      return res.status(409).json({ error: "Vous avez déjà signalé ce message." });
    }

    const safeReason = typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 500) : "Inapproprié / Signalé par l'utilisateur";
    await messageRef.update({
      flagged: true,
      flaggedBy: reporterId,
      reportedBy: admin.firestore.FieldValue.arrayUnion(reporterId),
      flaggedReason: safeReason,
      flaggedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    await db.collection("admin_alerts").add({
      type: "INAPPROPRIATE_MESSAGE",
      userId: reporterId,
      orderId: cleanOrderId,
      messageId: cleanMessageId,
      reason: safeReason,
      originalText: msgData.text || "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      resolved: false,
    });
    return res.json({ success: true, message: "Le message a été signalé avec succès." });
  } catch (error: unknown) {
    safeLogger.error("[orderChat] POST /api/v1/messages/report error", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur interne lors du signalement du message" });
  }
});

router.get("/api/v1/orders/:orderId/chat", authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { orderId } = req.params;
    if (!orderId || !SAFE_RESOURCE_ID_REGEX.test(orderId.trim())) return res.status(400).json({ error: "Identifiant de commande invalide" });
    const callerUid = req.user?.uid || "";
    const isAdmin = req.user?.role === "admin" || req.user?.role === "superadmin";
    const docSnap = await db.collection("orders").doc(orderId.trim()).get();
    if (!docSnap.exists) return res.status(404).json({ error: "Order not found" });

    const orderData = (docSnap.data() || {}) as Record<string, unknown>;
    const buyerId = orderData.userId || orderData.buyerId;
    if (!isAdmin && callerUid !== buyerId && !isOrderSeller(orderData, callerUid)) {
      return res.status(403).json({ error: "Accès refusé : vous n'êtes pas participant de cette commande." });
    }

    const shipping = orderData.shippingAddress as { fullName?: string; name?: string } | undefined;
    const buyerName = shipping?.fullName || shipping?.name || "Acheteur Olmart";
    const sellerId = getPrimarySellerId(orderData);
    let shopName = "Boutique Olmart";
    if (sellerId) {
      const shopSnap = await db.collection("publicProfiles").doc(sellerId).get();
      if (shopSnap.exists) shopName = shopSnap.data()?.shopName || shopName;
    }

    const [msgsSnap, logsSnap] = await Promise.all([
      db.collection("orders").doc(orderId.trim()).collection("messages").orderBy("createdAt", "asc").limit(200).get(),
      db.collection("orders").doc(orderId.trim()).collection("order_logs").orderBy("date", "asc").limit(200).get(),
    ]);
    return res.json({
      buyerName,
      shopName,
      messages: msgsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      logs: logsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data(), isLog: true })),
    });
  } catch (error: unknown) {
    safeLogger.error("[orderChat] GET /api/v1/orders/:orderId/chat error", { err: error instanceof Error ? error.message : String(error) });
    return res.status(500).json({ error: "Erreur interne lors de la récupération de la messagerie" });
  }
});

export default router;
