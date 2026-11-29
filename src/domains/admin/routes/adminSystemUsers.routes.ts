import { Response, Router } from "express";
import { z } from "zod";
import { admin, db } from "../../../config/firebase-admin";
import {
  authenticateToken,
  authorizeAdmin,
  require2FA,
  AuthenticatedRequest,
  clearUserProfileCache,
} from "../../../middlewares/auth";
import { safeLogger } from "../../../utils/logger";
import {
  ALLOWED_CAPABILITIES,
  sanitizeAdminUserProjection,
  sendInternalServerError,
} from "./adminSystem.helpers";

const router = Router();

const getUsersQuerySchema = z.object({
  role: z.string().optional(),
  status: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

// ADMIN ONLY: User Management
router.get("/admin/users", authenticateToken, authorizeAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parseResult = getUsersQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Paramètres de requête invalides.",
        details: parseResult.error.issues,
      });
    }

    const { role, status, limit } = parseResult.data;
    let query: admin.firestore.Query<admin.firestore.DocumentData> = db.collection("users");

    if (role) query = query.where("role", "==", role);
    if (status) query = query.where("status", "==", status);

    query = query.limit(limit);

    const snapshot = await query.get();
    const users = snapshot.docs.map((doc) =>
      sanitizeAdminUserProjection(doc.id, doc.data() as Record<string, unknown>)
    );

    res.json({ success: true, users });
  } catch (error: unknown) {
    return sendInternalServerError(res, "get users failed", error);
  }
});

router.put("/admin/users/:id/status", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.params.id;
    const { status, reason } = req.body;

    if (!["active", "suspended", "blocked"].includes(status)) {
      return res.status(400).json({ error: "Statut invalide" });
    }

    await db.collection("users").doc(userId).update({
      status,
      statusReason: reason || "",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Invalidate refresh tokens immediately when a user is suspended or blocked
    if (status === "suspended" || status === "blocked") {
      try {
        await admin.auth().revokeRefreshTokens(userId);
      } catch (authErr: unknown) {
        safeLogger.warn("Failed to revoke refresh tokens on user suspension", {
          userId,
          err: authErr instanceof Error ? authErr.message : String(authErr),
        });
      }
    }

    await db.collection("audit_logs").add({
      type: "USER_MANAGEMENT",
      action: "UPDATE_STATUS",
      targetUserId: userId,
      adminId: req.user?.uid || "admin",
      details: { newStatus: status, reason },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true });
  } catch (error: unknown) {
    return sendInternalServerError(res, "update user status failed", error);
  }
});

router.put("/admin/users/:id/role", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.params.id;
    const { role } = req.body;

    if (!["buyer", "seller", "artisan", "property_owner", "admin", "superadmin"].includes(role)) {
      return res.status(400).json({ error: "Rôle invalide" });
    }

    // Only superadmin can assign administrative roles
    if ((role === "admin" || role === "superadmin") && req.user?.role !== "superadmin") {
      return res.status(403).json({
        error: "Seul un superadministrateur peut attribuer les rôles d'administration",
      });
    }

    await db.collection("users").doc(userId).update({
      role,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const isTargetAdmin = role === "admin" || role === "superadmin";
    const customClaims = {
      role,
      admin: isTargetAdmin,
      isAdmin: isTargetAdmin,
    };
    await admin.auth().setCustomUserClaims(userId, customClaims);
    clearUserProfileCache(userId);

    // Invalidate refresh tokens on role change/downgrade to force re-authentication with new claims
    try {
      await admin.auth().revokeRefreshTokens(userId);
    } catch (authErr: unknown) {
      safeLogger.warn("Failed to revoke refresh tokens on role update", {
        userId,
        err: authErr instanceof Error ? authErr.message : String(authErr),
      });
    }

    await db.collection("audit_logs").add({
      type: "USER_MANAGEMENT",
      action: "UPDATE_ROLE",
      targetUserId: userId,
      adminId: req.user?.uid || "admin",
      details: { newRole: role },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, role });
  } catch (error: unknown) {
    return sendInternalServerError(res, "update user role failed", error);
  }
});

router.put("/admin/users/:id/client-type", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.params.id;
    const { clientType, isB2BVerified } = req.body;

    if (!["B2C", "B2B_PARTICULIER", "B2B_ENTREPRISE"].includes(clientType)) {
      return res.status(400).json({ error: "Type de client invalide" });
    }

    await db.collection("users").doc(userId).update({
      clientType,
      isB2BVerified: isB2BVerified !== undefined ? Boolean(isB2BVerified) : false,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true });
  } catch (error: unknown) {
    return sendInternalServerError(res, "update client-type failed", error);
  }
});

router.put("/admin/users/:id/capabilities", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.params.id;
    const { capabilities } = req.body;

    if (!Array.isArray(capabilities) || !capabilities.every((c) => typeof c === "string")) {
      return res.status(400).json({
        error: "Les fonctionnalités (capabilities) doivent être un tableau de chaînes.",
      });
    }

    const invalidCaps = capabilities.filter(
      (c) => !ALLOWED_CAPABILITIES.includes(c as (typeof ALLOWED_CAPABILITIES)[number])
    );
    if (invalidCaps.length > 0) {
      return res.status(400).json({
        error: `Fonctionnalité(s) non autorisée(s): ${invalidCaps.join(", ")}. Valeurs admises: ${ALLOWED_CAPABILITIES.join(", ")}`,
      });
    }

    await db.collection("users").doc(userId).update({
      capabilities,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await db.collection("audit_logs").add({
      type: "USER_MANAGEMENT",
      action: "UPDATE_CAPABILITIES",
      targetUserId: userId,
      adminId: req.user?.uid || "admin",
      details: { capabilities },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, capabilities });
  } catch (error: unknown) {
    return sendInternalServerError(res, "update capabilities failed", error);
  }
});

export default router;
