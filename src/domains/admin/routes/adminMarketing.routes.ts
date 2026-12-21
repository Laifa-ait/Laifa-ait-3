import { Response, Router } from "express";
import DOMPurify from "isomorphic-dompurify";
import { admin, db } from "../../../config/firebase-admin";
import { authenticateToken, authorizeAdmin, require2FA, AuthenticatedRequest } from "../../../middlewares/auth";
import { AdminCouponCreateSchema, AdminCouponStatusUpdateSchema } from "../../../validators/adminValidators";
import { safeLogger } from "../../../utils/logger";
import { CouponService } from "../../marketing/coupon.service";
import adminBannerRouter from "./adminBanner.routes";

function escapeNewsletterHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeNewsletterImageUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return escapeNewsletterHtml(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return escapeNewsletterHtml(parsed.toString());
  } catch {
    return null;
  }
}

const router = Router();

router.use(adminBannerRouter);


// Coupons / Promotions
router.get("/admin/promotions/coupons", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const snap = await db.collection("coupons").orderBy("createdAt", "desc").limit(500).get();
    const coupons = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, coupons });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur lecture coupons", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.post("/admin/promotions/coupons", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = AdminCouponCreateSchema.safeParse(req.body);
    if (!parseResult.success) {
      const errorMessage = parseResult.error.issues.map((i) => i.message).join(", ");
      return res.status(400).json({ error: errorMessage || "Données de coupon invalides" });
    }

    const validated = parseResult.data;
    const upperCode = validated.code;
    const normalizedDiscountType = CouponService.normalizeDiscountType(validated.discountType);
    const minOrder = validated.minOrderValue ?? validated.minOrderAmount ?? 0;
    const maxDiscount = validated.maxDiscountAmount ?? validated.maxDiscount ?? null;
    const maxUses = validated.usageLimit ?? validated.maxUses ?? null;
    const rawStart = validated.startAt ?? validated.startsAt;
    const startDate = rawStart ? CouponService.parseCouponDate(rawStart) : null;
    const rawExpiry = validated.expiresAt ?? validated.expiryDate;
    const expiryDate = rawExpiry ? CouponService.parseCouponDate(rawExpiry) : null;

    if (startDate && expiryDate && startDate >= expiryDate) {
      return res.status(400).json({ error: "La date de début doit être antérieure à la date d'expiration" });
    }

    // Atomic uniqueness check & coupon creation via Firestore transaction
    const codeLockRef = db.collection("coupon_codes").doc(upperCode);
    const newCouponRef = db.collection("coupons").doc();

    const resultCoupon = await db.runTransaction(async (t) => {
      const lockDoc = await t.get(codeLockRef);
      if (lockDoc.exists) {
        throw new Error("Un coupon avec ce code existe déjà");
      }

      const existingQuery = await t.get(db.collection("coupons").where("code", "==", upperCode).limit(1));
      if (!existingQuery.empty) {
        throw new Error("Un coupon avec ce code existe déjà");
      }

      const couponData = {
        code: upperCode,
        discountType: normalizedDiscountType,
        discountValue: Number(validated.discountValue),
        minOrderValue: minOrder,
        minOrderAmount: minOrder,
        maxDiscountAmount: maxDiscount,
        maxDiscount: maxDiscount,
        startAt: startDate ? admin.firestore.Timestamp.fromDate(startDate) : null,
        startsAt: startDate ? admin.firestore.Timestamp.fromDate(startDate) : null,
        expiresAt: expiryDate ? admin.firestore.Timestamp.fromDate(expiryDate) : null,
        expiryDate: expiryDate ? admin.firestore.Timestamp.fromDate(expiryDate) : null,
        usageLimit: maxUses,
        maxUses: maxUses,
        maxUsesPerUser: validated.maxUsesPerUser ?? (validated.singleUsePerClient ? 1 : null),
        singleUsePerClient: Boolean(validated.singleUsePerClient),
        limitedToCategories: Array.isArray(validated.limitedToCategories) ? validated.limitedToCategories : [],
        limitedToSellers: Array.isArray(validated.limitedToSellers) ? validated.limitedToSellers : [],
        sellerId: validated.sellerId || null,
        usageCount: 0,
        usedCount: 0,
        usedBy: [],
        userUsages: {},
        isActive: validated.isActive !== false,
        createdBy: req.user?.uid || "admin",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      t.set(codeLockRef, {
        couponId: newCouponRef.id,
        code: upperCode,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      t.set(newCouponRef, couponData);

      return { id: newCouponRef.id, ...couponData };
    });

    await db.collection("audit_logs").add({
      type: "MARKETING",
      action: "CREATE_COUPON",
      adminId: req.user?.uid || "admin",
      details: { code: upperCode, discountValue: validated.discountValue, discountType: normalizedDiscountType },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, coupon: resultCoupon });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur interne";
    if (msg.includes("existe déjà")) {
      return res.status(400).json({ error: msg });
    }
    safeLogger.error("[AdminMarketing] ❌ Erreur création coupon", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.put("/admin/promotions/coupons/:id/status", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const parseResult = AdminCouponStatusUpdateSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Champ isActive booléen requis" });
    }

    const couponRef = db.collection("coupons").doc(id);
    const couponSnap = await couponRef.get();
    if (!couponSnap.exists) {
      return res.status(404).json({ error: "Coupon introuvable" });
    }

    await couponRef.update({
      isActive: parseResult.data.isActive,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur mise à jour statut coupon", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.delete("/admin/promotions/coupons/:id", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const couponRef = db.collection("coupons").doc(id);
    const couponSnap = await couponRef.get();

    if (!couponSnap.exists) {
      return res.status(404).json({ error: "Coupon introuvable" });
    }

    const couponData = couponSnap.data() as Record<string, unknown>;
    const usedCount = Number(couponData.usedCount || couponData.usageCount || 0);
    const usedByArray = Array.isArray(couponData.usedBy) ? couponData.usedBy : [];

    // Check if coupon was ever used in historical orders
    let hasOrderUsage = usedCount > 0 || usedByArray.length > 0;
    if (!hasOrderUsage && couponData.code) {
      const orderQuery = await db.collection("orders").where("couponCode", "==", couponData.code).limit(1).get();
      hasOrderUsage = !orderQuery.empty;
    }

    if (hasOrderUsage) {
      // Deactivate instead of physical delete to preserve financial history integrity
      await couponRef.update({
        isActive: false,
        deactivatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return res.json({
        success: true,
        deactivated: true,
        message: "Le coupon a été désactivé pour conserver l'historique des commandes passées.",
      });
    }

    // If never used, safely remove document and lock
    const batch = db.batch();
    batch.delete(couponRef);
    if (couponData.code) {
      batch.delete(db.collection("coupon_codes").doc(String(couponData.code).toUpperCase().trim()));
    }
    await batch.commit();

    res.json({ success: true, deleted: true });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur suppression coupon", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.post("/admin/promotions/coupons/:id/click", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({ error: "Identifiant de coupon invalide." });
    }
    const couponRef = db.collection("coupons").doc(id);
    const couponSnap = await couponRef.get();
    if (!couponSnap.exists) {
      return res.status(404).json({ error: "Coupon introuvable." });
    }
    await couponRef.update({
      clickCount: admin.firestore.FieldValue.increment(1),
    });
    res.json({ success: true });
  } catch (err: unknown) {
    const errCode = (err as { code?: number | string } | null)?.code;
    if (errCode === 5 || errCode === "not-found") {
      return res.status(404).json({ error: "Coupon introuvable." });
    }
    safeLogger.error("[AdminMarketing] ❌ Erreur incrément clic coupon", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// Newsletter & Emails
router.post("/admin/send-newsletter", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { subject, content, blocks, targetAudience } = req.body;
    const htmlContent =
      typeof content === "string" && content.trim()
        ? DOMPurify.sanitize(content, {
            ALLOWED_URI_REGEXP: /^(?:https?:\/\/|mailto:|\/(?!\/))/i,
          })
        : Array.isArray(blocks) && blocks.length > 0
          ? blocks
              .slice(0, 100)
              .map((b: { type?: string; content?: string; productName?: string; productPrice?: number }) => {
                if (b.type === "title") return `<h2>${escapeNewsletterHtml(b.content)}</h2>`;
                if (b.type === "image") {
                  const safeSrc = sanitizeNewsletterImageUrl(b.content);
                  return safeSrc
                    ? `<img src="${safeSrc}" alt="Olmart" style="max-width:100%;border-radius:16px;" />`
                    : "";
                }
                if (b.type === "product") {
                  const numericPrice = Number(b.productPrice);
                  const safePrice = Number.isFinite(numericPrice) && numericPrice >= 0 ? numericPrice : 0;
                  return `<div><strong>${escapeNewsletterHtml(b.productName || b.content)}</strong> - ${safePrice} DZD</div>`;
                }
                return `<p>${escapeNewsletterHtml(b.content)}</p>`;
              })
              .filter(Boolean)
              .join("\n")
          : "";

    if (!subject || !htmlContent) {
      return res.status(400).json({ error: "Sujet et contenu requis" });
    }

    let subscribersQuery: admin.firestore.Query<admin.firestore.DocumentData> = db.collection("newsletter_subscribers").where("active", "==", true);
    if (targetAudience && targetAudience !== "all") {
      subscribersQuery = subscribersQuery.where("segment", "==", targetAudience);
    }

    const pageSize = 500;
    const batchSize = 100;
    let lastDoc: admin.firestore.QueryDocumentSnapshot<admin.firestore.DocumentData> | null = null;
    let totalSent = 0;

    let hasMore = true;
    while (hasMore) {
      let pageQuery = subscribersQuery
        .orderBy(admin.firestore.FieldPath.documentId())
        .limit(pageSize);
      if (lastDoc) {
        pageQuery = pageQuery.startAfter(lastDoc);
      }

      const snap = await pageQuery.get();
      if (snap.empty) {
        break;
      }

      const emails = snap.docs
        .map((doc) => doc.data().email)
        .filter((email): email is string => typeof email === "string" && email.trim().length > 0);

      for (let i = 0; i < emails.length; i += batchSize) {
        const chunk = emails.slice(i, i + batchSize);
        const mailPromises = chunk.map((email: string) =>
          db.collection("mail").add({
            to: email,
            message: {
              subject,
              html: htmlContent,
            },
          })
        );
        await Promise.all(mailPromises);
      }

      totalSent += emails.length;
      lastDoc = snap.docs[snap.docs.length - 1];
      hasMore = snap.docs.length === pageSize;
    }

    if (totalSent === 0) {
      return res.status(400).json({ error: "Aucun abonné actif trouvé pour ce segment" });
    }

    await db.collection("newsletter_campaigns").add({
      subject,
      targetAudience: targetAudience || "all",
      recipientCount: totalSent,
      sentAt: admin.firestore.FieldValue.serverTimestamp(),
      sentBy: req.user?.uid || "admin",
    });

    await db.collection("audit_logs").add({
      type: "MARKETING",
      action: "NEWSLETTER_SENT",
      adminId: req.user?.uid || "admin",
      details: { subject, recipientCount: totalSent },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, count: totalSent });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur envoi newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.get("/admin/newsletter/stats", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const totalSnap = await db.collection("newsletter_subscribers").count().get();
    const activeSnap = await db.collection("newsletter_subscribers").where("active", "==", true).count().get();
    const campaignsSnap = await db.collection("newsletter_campaigns").count().get();

    res.json({
      success: true,
      stats: {
        totalSubscribers: totalSnap.data().count,
        activeSubscribers: activeSnap.data().count,
        totalCampaignsSent: campaignsSnap.data().count,
      },
    });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur lecture stats newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.get("/admin/newsletter/subscribers", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const snap = await db.collection("newsletter_subscribers").orderBy("createdAt", "desc").limit(100).get();
    const subscribers = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, subscribers });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur lecture abonnés newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.get("/admin/newsletter/campaigns", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const snap = await db.collection("newsletter_campaigns").orderBy("sentAt", "desc").limit(50).get();
    const campaigns = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, campaigns });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur lecture campagnes newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.post("/admin/newsletter/campaigns", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, subject, body, segment } = req.body;
    if (!name || !subject || !body) {
      return res.status(400).json({ error: "Nom, sujet et corps du message requis" });
    }
    const campaignData = {
      name,
      subject,
      body,
      segment: segment || "all",
      status: "draft",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      createdBy: req.user?.uid || "admin",
    };
    const ref = await db.collection("newsletter_campaigns").add(campaignData);
    res.json({ success: true, campaign: { id: ref.id, ...campaignData } });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur création campagne newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.get("/admin/newsletter/settings", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const doc = await db.collection("system_config").doc("newsletter").get();
    const settings = doc.exists ? doc.data() : { senderName: "Olmart", senderEmail: "newsletter@olmart.dz" };
    res.json({ success: true, settings });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur lecture paramètres newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

router.post("/admin/newsletter/settings", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { senderName, senderEmail, replyTo, footerText } = req.body;
    await db.collection("system_config").doc("newsletter").set(
      {
        senderName,
        senderEmail,
        replyTo,
        footerText,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: req.user?.uid || "admin",
      },
      { merge: true }
    );
    res.json({ success: true });
  } catch (err: unknown) {
    safeLogger.error("[AdminMarketing] ❌ Erreur mise à jour paramètres newsletter", { err });
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

export default router;
