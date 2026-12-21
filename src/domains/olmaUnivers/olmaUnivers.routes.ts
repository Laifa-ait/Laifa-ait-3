import { Router, Request, Response } from "express";
import { z } from "zod";
import { db } from "../../config/firebase-admin";
import { DEFAULT_OLMA_APPS } from "../../data/olmaUniversData";
import { OlmaAppModule } from "../../types/olmaUnivers";
import { safeLogger } from "../../utils/logger";
import { authenticateToken, authorizeAdmin, require2FA } from "../../middlewares/auth";
import { strictLimiter } from "../../middlewares/rateLimiters";

const waitlistNotifySchema = z.object({
  email: z.string().trim().email("Format email invalide").max(254).optional().or(z.literal("")),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  wilaya: z.string().trim().max(80).optional().or(z.literal("")),
});

const safeAppIdSchema = z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/);
const localizedTextSchema = z.object({
  fr: z.string().max(500).optional(),
  ar: z.string().max(500).optional(),
  en: z.string().max(500).optional(),
});
const olmaAppPayloadSchema = z
  .object({
    id: safeAppIdSchema.optional(),
    slug: z.string().trim().min(1).max(80).optional(),
    title: localizedTextSchema.optional(),
    description: localizedTextSchema.optional(),
    longDescription: localizedTextSchema.optional(),
    icon: z.string().max(120).optional(),
    gradient: z.string().max(160).optional(),
    badgeColor: z.string().max(80).optional(),
    category: z.enum([
      "services",
      "immo",
      "auto",
      "ecommerce",
      "logistics",
      "food",
      "deals",
      "tech",
      "fashion",
      "artisanat",
      "general",
    ]).optional(),
    status: z.enum(["active", "beta", "coming_soon", "maintenance", "hidden"]).optional(),
    badge: localizedTextSchema.optional(),
    isFeatured: z.boolean().optional(),
    order: z.number().int().min(0).max(10000).optional(),
    targetRoute: z.string().max(200).optional(),
    actionType: z.enum(["route", "category", "filter", "external"]).optional(),
    filterKey: z.string().max(120).optional(),
    externalUrl: z.string().url().max(500).refine((u) => /^https?:\/\//i.test(u), "Protocole http(s) requis").optional(),
    tags: z.array(z.string().max(60)).max(20).optional(),
    waitingListCount: z.number().int().min(0).optional(),
    showInHomeShortcuts: z.boolean().optional(),
  })
  .strict();

export const olmaUniversRouter = Router();

// Protect all admin endpoints under /admin/univers
olmaUniversRouter.use("/admin/univers", authenticateToken, authorizeAdmin, require2FA);

// 1. Get Ecosystem Applications
olmaUniversRouter.get("/univers/apps", async (_req: Request, res: Response) => {
  try {
    if (!db) {
      return res.json({ success: true, data: DEFAULT_OLMA_APPS, source: "default" });
    }
    const snapshot = await db.collection("olma_univers_apps").orderBy("order", "asc").limit(100).get();
    if (snapshot.empty) {
      return res.json({ success: true, data: DEFAULT_OLMA_APPS, source: "default" });
    }
    const validMap = new Map(DEFAULT_OLMA_APPS.map((a) => [a.id, a]));
    const apps: OlmaAppModule[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data() as OlmaAppModule;
      const defApp = validMap.get(data.id);
      if (defApp) {
        apps.push({
          ...defApp,
          waitingListCount: data.waitingListCount ?? defApp.waitingListCount ?? 0,
        });
      }
    });
    // Fallback if missing any default app
    const fetchedIds = new Set(apps.map((a) => a.id));
    DEFAULT_OLMA_APPS.forEach((defApp) => {
      if (!fetchedIds.has(defApp.id)) {
        apps.push(defApp);
      }
    });
    apps.sort((a, b) => a.order - b.order);
    return res.json({ success: true, data: apps, source: "firestore" });
  } catch (error) {
    safeLogger.error("Error fetching Olma Univers apps", { err: error instanceof Error ? error.message : String(error) });
    return res.json({ success: true, data: DEFAULT_OLMA_APPS, source: "default" });
  }
});

// 2. Register User Interest / Waitlist (ACID Transaction)
olmaUniversRouter.post("/univers/apps/:id/notify", strictLimiter, async (req: Request, res: Response) => {
  const idParsed = safeAppIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(400).json({
      success: false,
      error: "Identifiant d'application invalide.",
    });
  }
  const id = idParsed.data;
  const parsed = waitlistNotifySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: "Données d'inscription invalides.",
      details: parsed.error.issues,
    });
  }
  const { email, phone, wilaya } = parsed.data;

  try {
    if (db) {
      const appRef = db.collection("olma_univers_apps").doc(id);
      const waitlistRef = db.collection("olma_univers_waitlist").doc();

      await db.runTransaction(async (transaction) => {
        const appDoc = await transaction.get(appRef);
        if (appDoc.exists) {
          const currentCount = appDoc.data()?.waitingListCount || 0;
          transaction.update(appRef, { waitingListCount: currentCount + 1 });
        }
        transaction.set(waitlistRef, {
          appId: id,
          email: email || null,
          phone: phone || null,
          wilaya: wilaya || null,
          createdAt: new Date().toISOString()
        });
      });
    }

    return res.json({
      success: true,
      message: "Votre intérêt pour cette application a été enregistré avec succès !"
    });
  } catch (err) {
    safeLogger.error("Waitlist transaction error", { appId: id, err: err instanceof Error ? err.message : String(err) });
    return res.status(500).json({
      success: false,
      error: "Impossible d'enregistrer votre inscription pour le moment."
    });
  }
});

// 3. Admin: Update or Toggle Application
olmaUniversRouter.put("/admin/univers/apps/:id", async (req: Request, res: Response) => {
  const idParsed = safeAppIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(400).json({ success: false, error: "Identifiant d'application invalide." });
  }
  const parsed = olmaAppPayloadSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: "Données de mise à jour invalides.",
      details: parsed.error.issues,
    });
  }
  const id = idParsed.data;
  const updateData = parsed.data;

  try {
    if (db) {
      await db.collection("olma_univers_apps").doc(id).set(updateData, { merge: true });
    }
    return res.json({
      success: true,
      message: `L'application ${id} a été mise à jour dans le Dashboard Admin Olma.`
    });
  } catch (err) {
    safeLogger.error("Admin app update error", { appId: id, err: err instanceof Error ? err.message : String(err) });
    return res.status(500).json({ success: false, error: "Erreur lors de la mise à jour." });
  }
});

// 4. Admin: Create New Application / Shortcut
olmaUniversRouter.post("/admin/univers/apps", async (req: Request, res: Response) => {
  const parsed = olmaAppPayloadSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: "Données de création invalides.",
      details: parsed.error.issues,
    });
  }
  const newApp = {
    ...parsed.data,
    id: parsed.data.id || `app-${Date.now()}`,
  };

  try {
    if (db) {
      await db.collection("olma_univers_apps").doc(newApp.id).set(newApp, { merge: true });
    }
    return res.json({
      success: true,
      data: newApp,
      message: `Application ${newApp.title?.fr || newApp.id} créée avec succès.`
    });
  } catch (err) {
    safeLogger.error("Admin app create error", { appId: newApp.id, err: err instanceof Error ? err.message : String(err) });
    return res.status(500).json({ success: false, error: "Erreur lors de la création de l'application." });
  }
});

// 5. Admin: Delete Application / Shortcut
olmaUniversRouter.delete("/admin/univers/apps/:id", async (req: Request, res: Response) => {
  const idParsed = safeAppIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(400).json({ success: false, error: "Identifiant d'application invalide." });
  }
  const id = idParsed.data;

  try {
    if (db) {
      await db.collection("olma_univers_apps").doc(id).delete();
    }
    return res.json({
      success: true,
      message: `L'application ${id} a été supprimée.`
    });
  } catch (err) {
    safeLogger.error("Admin app delete error", { appId: id, err: err instanceof Error ? err.message : String(err) });
    return res.status(500).json({ success: false, error: "Erreur lors de la suppression." });
  }
});

// 6. Admin: Seed Initial Ecosystem Apps into Firestore
olmaUniversRouter.post("/admin/univers/seed", async (_req: Request, res: Response) => {
  try {
    if (db) {
      // Purge legacy records to ensure clean ecosystem app catalog
      const existing = await db.collection("olma_univers_apps").limit(200).get();
      if (!existing.empty) {
        const deleteBatch = db.batch();
        existing.forEach((doc) => deleteBatch.delete(doc.ref));
        await deleteBatch.commit();
      }

      const batch = db.batch();
      DEFAULT_OLMA_APPS.forEach((app) => {
        const ref = db.collection("olma_univers_apps").doc(app.id);
        batch.set(ref, app);
      });
      await batch.commit();
      safeLogger.info("Mapped Olma Univers Ecosystem Seed in Firestore");
    }
    return res.json({
      success: true,
      message: "Applications de l'écosystème Olma Univers initialisées avec succès dans Firestore."
    });
  } catch (err) {
    safeLogger.error("Error seeding Olma Univers apps", { err: err instanceof Error ? err.message : String(err) });
    return res.status(500).json({ success: false, error: "Erreur lors de l'initialisation des applications." });
  }
});
