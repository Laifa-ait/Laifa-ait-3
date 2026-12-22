import crypto from "node:crypto";
import { Request, Response, Router } from "express";
import { z } from "zod";
import { admin, db } from "../../../config/firebase-admin";
import { authenticateToken, authorizeAdmin, require2FA, AuthenticatedRequest } from "../../../middlewares/auth";
import { LocaleStorageService } from "../../../services/LocaleStorageService";
import { getTelemetryStats } from "../../../utils/telemetry";
import { sendInternalServerError } from "./adminSystem.helpers";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const SafeTranslationKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine((val) => !val.split(".").some((seg) => FORBIDDEN_KEYS.has(seg)), "Clé de traduction interdite");
const SafeTranslationValueSchema = z.string().max(2000);
const SaveTranslationSchema = z.union([
  z.object({
    lang: z.enum(["fr", "ar", "en"]),
    key: SafeTranslationKeySchema,
    value: SafeTranslationValueSchema,
  }).strict(),
  z.object({
    key: SafeTranslationKeySchema,
    fr: SafeTranslationValueSchema.optional(),
    ar: SafeTranslationValueSchema.optional(),
    en: SafeTranslationValueSchema.optional(),
  }).strict().refine((v) => v.fr !== undefined || v.ar !== undefined || v.en !== undefined, "Au moins une langue requise"),
]);

const router = Router();

// ADMIN ONLY: Zero-cost in-memory Ring Buffer Telemetry (ACID transaction latencies & Background workers)
router.get("/admin/telemetry", authenticateToken, authorizeAdmin, require2FA, (_req: AuthenticatedRequest, res: Response) => {
  const stats = getTelemetryStats();
  return res.json({ success: true, data: stats });
});

// ADMIN ONLY: DANGER ZONE - Database Wipe / Reset (Restricted to non-production environments)
router.post("/admin/danger-zone-wipe", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // 1. Strict Production Guard: Global database wipe is strictly forbidden in production.
    if (process.env.NODE_ENV === "production") {
      await db.collection("audit_logs").add({
        type: "SECURITY_ALERT",
        action: "DANGER_ZONE_WIPE_BLOCKED_IN_PRODUCTION",
        adminId: req.user?.uid || "unknown",
        ip: req.ip || req.socket.remoteAddress || "unknown",
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });
      return res.status(403).json({
        error: "Opération de réinitialisation globale formellement interdite et désactivée en environnement de production.",
      });
    }

    const { confirmationCode } = req.body;
    const requiredSecret = process.env.DANGER_ZONE_SECRET;

    // 2. Secret Verification: Must be explicitly configured in non-production environment.
    if (!requiredSecret || requiredSecret.trim() === "") {
      return res.status(500).json({
        error: "DANGER_ZONE_SECRET non configuré sur le serveur. Opération impossible.",
      });
    }

    const candidateBuf = Buffer.from(typeof confirmationCode === "string" ? confirmationCode : "", "utf8");
    const expectedBuf = Buffer.from(requiredSecret.trim(), "utf8");
    const secretValid =
      candidateBuf.length === expectedBuf.length &&
      candidateBuf.length > 0 &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf);
    if (!secretValid) {
      await db.collection("audit_logs").add({
        type: "SECURITY_ALERT",
        action: "DANGER_ZONE_WIPE_INVALID_SECRET",
        adminId: req.user?.uid || "unknown",
        ip: req.ip || req.socket.remoteAddress || "unknown",
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });
      return res.status(400).json({ error: "Code de confirmation de sécurité invalide." });
    }

    // 3. 24h Safety Window check via system_config (fail-closed)
    const configDoc = await db.collection("system_config").doc("danger_zone").get();
    const wipeRequestedAt = configDoc.exists ? configDoc.data()?.wipeRequestedAt : null;
    if (!wipeRequestedAt || typeof wipeRequestedAt.toDate !== "function") {
      return res.status(403).json({
        error: "Aucune demande préalable de réinitialisation active (system_config/danger_zone.wipeRequestedAt requis).",
      });
    }
    const hoursPassed = (Date.now() - wipeRequestedAt.toDate().getTime()) / (1000 * 60 * 60);
    if (hoursPassed < 24) {
      return res.status(400).json({
        error: `Délai de sécurité de 24h non révolu. Il reste ${Math.ceil(24 - hoursPassed)} heures avant déverrouillage.`,
      });
    }

    const collectionsToClear = [
      "products",
      "orders",
      "withdrawals",
      "disputes",
      "coupons",
      "finance_logs",
      "user_notifications",
    ];

    for (const collName of collectionsToClear) {
      let hasMore = true;
      let iterations = 0;
      const MAX_BATCH_ROUNDS = 50; // Safety guard: max 22,500 docs per collection per wipe

      while (hasMore && iterations < MAX_BATCH_ROUNDS) {
        iterations++;
        const snap = await db.collection(collName).limit(450).get();
        if (snap.empty) {
          hasMore = false;
          break;
        }

        const batch = db.batch();
        snap.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();

        if (snap.size < 450) {
          hasMore = false;
        }
      }
    }

    await db.collection("audit_logs").add({
      type: "DANGER_ZONE",
      action: "DATABASE_WIPE",
      adminId: req.user?.uid || "admin",
      details: "Nettoyage intégral effectué en environnement hors-production après validation stricte.",
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, message: "Réinitialisation des données de test effectuée avec succès." });
  } catch (err: unknown) {
    return sendInternalServerError(res, "danger-zone-wipe failed", err);
  }
});

// GET & POST Translations Management (Authoritative Firestore backing for Cloud Run)
router.get("/translations", async (req: Request, res: Response) => {
  try {
    const lang = (req.query.lang as string) || "fr";
    if (!["fr", "ar", "en"].includes(lang)) {
      return res.status(400).json({ error: "Langue non supportée." });
    }
    const translations = await LocaleStorageService.getMergedLocale(lang);
    res.json({ success: true, translations });
  } catch (error: unknown) {
    return sendInternalServerError(res, "get translations failed", error);
  }
});

router.post("/admin/save-translation", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = SaveTranslationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Paramètres de traduction manquants ou invalides." });
    }
    const data = parsed.data;
    if ("lang" in data) {
      await LocaleStorageService.saveTranslation(data.key, { [data.lang]: data.value }, req.user?.uid);
      return res.json({ success: true, message: "Traduction enregistrée avec succès." });
    }
    await LocaleStorageService.saveTranslation(
      data.key,
      { fr: data.fr, ar: data.ar, en: data.en },
      req.user?.uid
    );
    return res.json({ success: true, message: "Traductions enregistrées avec succès." });
  } catch (error: unknown) {
    return sendInternalServerError(res, "save-translation failed", error);
  }
});

export default router;
