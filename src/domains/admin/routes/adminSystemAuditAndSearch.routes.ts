import { Response, Router } from "express";
import { admin, db } from "../../../config/firebase-admin";
import { authenticateToken, authorizeAdmin, require2FA, AuthenticatedRequest } from "../../../middlewares/auth";
import { PRODUCT_STATUSES } from "../../product/product.status";
import { sendInternalServerError } from "./adminSystem.helpers";

const router = Router();

interface SearchEngineConfigUpdates {
  provider: string;
  nodeUrl: string;
  indexName: string;
  updatedAt: admin.firestore.FieldValue;
  updatedBy: string;
  apiKey?: string;
}

// Audit logs
router.get("/admin/audit-logs", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limitNum = parseInt((req.query.limit as string) || "50", 10);
    const snapshot = await db.collection("audit_logs").orderBy("timestamp", "desc").limit(limitNum).get();
    const logs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    res.json({ success: true, logs });
  } catch (error: unknown) {
    return sendInternalServerError(res, "get audit-logs failed", error);
  }
});

// CSV & JSON Structured Exports
router.get("/admin/reports/export", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawType = String(req.query.type || "").trim();
    const typeMap: Record<string, "orders" | "sellers" | "finances" | "users"> = {
      orders: "orders",
      "Export Commandes": "orders",
      sellers: "sellers",
      "Performance Vendeurs": "sellers",
      finances: "finances",
      "Rapport Financier": "finances",
      users: "users",
      "Base Utilisateurs": "users",
    };

    const resolvedType = typeMap[rawType];
    if (!resolvedType) {
      return res.status(400).json({ error: "Type de rapport invalide (orders, sellers, finances, users)" });
    }

    let headers: string[] = [];
    const rows: (string | number)[][] = [];

    if (resolvedType === "orders") {
      const snap = await db.collection("orders").limit(500).get();
      headers = ["ID", "Client", "Montant (DZD)", "Statut", "Date"];
      snap.docs.forEach((doc) => {
        const d = doc.data();
        const dateStr = d.createdAt && typeof d.createdAt.toDate === "function" ? d.createdAt.toDate().toISOString() : "";
        rows.push([
          doc.id,
          String(d.customerName || d.buyerName || ""),
          Number(d.totalAmount || d.total || 0),
          String(d.status || ""),
          dateStr,
        ]);
      });
    } else if (resolvedType === "sellers") {
      const snap = await db.collection("users").where("role", "==", "seller").limit(500).get();
      headers = ["ID", "Boutique", "Email", "Statut", "Wilaya"];
      snap.docs.forEach((doc) => {
        const d = doc.data();
        rows.push([
          doc.id,
          String(d.shopName || d.displayName || ""),
          String(d.email || ""),
          String(d.status || "active"),
          String(d.wilaya || ""),
        ]);
      });
    } else if (resolvedType === "finances") {
      const snap = await db.collection("withdrawals").limit(500).get();
      headers = ["ID", "VendeurID", "Montant (DZD)", "Statut", "Date"];
      snap.docs.forEach((doc) => {
        const d = doc.data();
        const dateStr = d.createdAt && typeof d.createdAt.toDate === "function" ? d.createdAt.toDate().toISOString() : "";
        rows.push([doc.id, String(d.sellerId || ""), Number(d.amount || 0), String(d.status || ""), dateStr]);
      });
    } else if (resolvedType === "users") {
      const snap = await db.collection("users").limit(500).get();
      headers = ["ID", "Nom", "Email", "Role", "Segment", "Statut", "Wilaya"];
      snap.docs.forEach((doc) => {
        const d = doc.data();
        rows.push([
          doc.id,
          String(d.displayName || ""),
          String(d.email || ""),
          String(d.role || "buyer"),
          String(d.clientType || "B2C"),
          String(d.status || "active"),
          String(d.wilaya || ""),
        ]);
      });
    }

    const filename = `olmart_report_${resolvedType}_${new Date().toISOString().slice(0, 10)}.csv`;
    res.status(200).json({
      success: true,
      headers,
      rows,
      filename,
      data: { headers, rows, filename },
    });
  } catch (error: unknown) {
    return sendInternalServerError(res, "reports export failed", error);
  }
});

// Search Configuration
router.get("/admin/search/config", authenticateToken, authorizeAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const doc = await db.collection("system_config").doc("search_engine").get();
    const config = doc.exists ? doc.data() : { provider: "typesense", apiKey: "", nodeUrl: "" };

    if (config?.apiKey) {
      config.apiKey = "••••••••" + config.apiKey.slice(-4);
    }

    res.json({ success: true, config });
  } catch (err: unknown) {
    return sendInternalServerError(res, "get search config failed", err);
  }
});

router.put("/admin/search/config", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { provider, apiKey, nodeUrl, indexName } = req.body;
    if (!["typesense", "algolia", "firestore_native"].includes(provider)) {
      return res.status(400).json({ error: "Moteur de recherche non supporté" });
    }

    const updates: SearchEngineConfigUpdates = {
      provider,
      nodeUrl: nodeUrl || "",
      indexName: indexName || "products",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: req.user?.uid || "admin",
    };

    if (apiKey && !apiKey.startsWith("••••")) {
      updates.apiKey = apiKey;
    }

    await db.collection("system_config").doc("search_engine").set(updates, { merge: true });

    await db.collection("audit_logs").add({
      type: "SYSTEM_CONFIG",
      action: "UPDATE_SEARCH_ENGINE",
      adminId: req.user?.uid || "admin",
      details: { provider, nodeUrl },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true });
  } catch (err: unknown) {
    return sendInternalServerError(res, "update search config failed", err);
  }
});

router.get("/admin/search/products-preview", authenticateToken, authorizeAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const snap = await db.collection("products").where("status", "==", PRODUCT_STATUSES.ACTIVE).limit(10).get();
    const products = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, count: products.length, sample: products });
  } catch (err: unknown) {
    return sendInternalServerError(res, "products-preview failed", err);
  }
});

export default router;
