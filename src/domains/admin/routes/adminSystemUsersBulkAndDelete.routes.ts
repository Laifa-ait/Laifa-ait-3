import { Response, Router } from "express";
import { admin, db } from "../../../config/firebase-admin";
import {
  authenticateToken,
  authorizeAdmin,
  require2FA,
  AuthenticatedRequest,
  clearUserProfileCache,
} from "../../../middlewares/auth";
import { safeLogger } from "../../../utils/logger";
import { areValidUserIds, assertAdminCanMutateTargetRole, pickHighestRole, sendInternalServerError } from "./adminSystem.helpers";

const router = Router();

router.post("/admin/users/bulk-status", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userIds, status, reason } = req.body;
    if (!Array.isArray(userIds) || userIds.length === 0 || !areValidUserIds(userIds)) {
      return res.status(400).json({ error: "Liste d'identifiants utilisateurs invalide" });
    }
    if (userIds.length > 100) return res.status(400).json({ error: "Maximum 100 utilisateurs par opération groupée." });
    if (!["active", "suspended", "blocked"].includes(status)) return res.status(400).json({ error: "Statut invalide" });

    const callerId = req.user?.uid;
    const callerRole = req.user?.role || "admin";
    const [targetSnaps, targetAuthRecords] = await Promise.all([
      Promise.all(userIds.map((uid) => db.collection("users").doc(uid).get())),
      Promise.all(userIds.map((uid) => admin.auth().getUser(uid).catch(() => null))),
    ]);
    for (let idx = 0; idx < userIds.length; idx += 1) {
      const uid = userIds[idx];
      const targetRole = pickHighestRole(targetSnaps[idx]?.exists ? targetSnaps[idx].data()?.role : undefined, targetAuthRecords[idx]?.customClaims);
      const check = assertAdminCanMutateTargetRole(callerId, callerRole, uid, targetRole);
      if (!check.allowed) return res.status(check.status).json({ error: check.error, targetUserId: uid });
    }

    const auditRef = await db.collection("audit_logs").add({
      type: "USER_MANAGEMENT",
      action: "BULK_UPDATE_STATUS",
      status: "INITIATED",
      targetUserIds: userIds,
      adminId: callerId || "admin",
      details: { newStatus: status, reason, count: userIds.length },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    const batchSize = 400;
    for (let i = 0; i < userIds.length; i += batchSize) {
      const chunk = userIds.slice(i, i + batchSize);
      const batch = db.batch();
      chunk.forEach((uid: string) => {
        const ref = db.collection("users").doc(uid);
        batch.update(ref, {
          status,
          statusReason: reason || "",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
      await batch.commit();
    }

    userIds.forEach((uid: string) => clearUserProfileCache(uid));

    // Invalidate refresh tokens for suspended/blocked users in bulk
    if (status === "suspended" || status === "blocked") {
      await Promise.allSettled(
        userIds.map((uid: string) =>
          admin.auth().revokeRefreshTokens(uid).catch((authErr: unknown) => {
            safeLogger.warn("Failed to revoke refresh tokens in bulk suspension", {
              uid,
              err: authErr instanceof Error ? authErr.message : String(authErr),
            });
          })
        )
      );
    }

    if (auditRef && typeof auditRef.update === "function") {
      await auditRef.update({
        status: "COMPLETED",
        completedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    res.json({ success: true, count: userIds.length });
  } catch (error: unknown) {
    return sendInternalServerError(res, "bulk-status failed", error);
  }
});

router.post("/admin/users/bulk-delete", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userIds } = req.body;
    if (!Array.isArray(userIds) || userIds.length === 0 || !areValidUserIds(userIds)) {
      return res.status(400).json({ error: "Liste d'identifiants utilisateurs invalide" });
    }
    if (userIds.length > 20) return res.status(400).json({ error: "La suppression en masse est limitée à 20 utilisateurs maximum par opération." });

    const callerId = req.user?.uid;
    const callerRole = req.user?.role || "admin";
    const [targetSnaps, targetAuthRecords] = await Promise.all([
      Promise.all(userIds.map((uid) => db.collection("users").doc(uid).get())),
      Promise.all(userIds.map((uid) => admin.auth().getUser(uid).catch(() => null))),
    ]);
    for (let idx = 0; idx < userIds.length; idx += 1) {
      const uid = userIds[idx];
      const targetRole = pickHighestRole(targetSnaps[idx]?.exists ? targetSnaps[idx].data()?.role : undefined, targetAuthRecords[idx]?.customClaims);
      const check = assertAdminCanMutateTargetRole(callerId, callerRole, uid, targetRole);
      if (!check.allowed) return res.status(check.status).json({ error: check.error, targetUserId: uid });
    }

    const auditRef = await db.collection("audit_logs").add({
      type: "USER_MANAGEMENT",
      action: "BULK_DELETE_USERS",
      status: "INITIATED",
      targetUserIds: userIds,
      adminId: callerId || "admin",
      details: { count: userIds.length },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    const batchSize = 400;
    for (let i = 0; i < userIds.length; i += batchSize) {
      const chunk = userIds.slice(i, i + batchSize);
      const batch = db.batch();
      chunk.forEach((uid: string) => {
        const ref = db.collection("users").doc(uid);
        batch.delete(ref);
      });
      await batch.commit();
    }

    userIds.forEach((uid: string) => clearUserProfileCache(uid));

    // Invalidate refresh tokens on bulk delete
    await Promise.allSettled(
      userIds.map((uid: string) =>
        admin.auth().revokeRefreshTokens(uid).catch((authErr: unknown) => {
          safeLogger.warn("Failed to revoke refresh tokens on bulk user deletion", {
            uid,
            err: authErr instanceof Error ? authErr.message : String(authErr),
          });
        })
      )
    );

    if (auditRef && typeof auditRef.update === "function") {
      await auditRef.update({
        status: "COMPLETED",
        completedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    res.json({ success: true, count: userIds.length });
  } catch (error: unknown) {
    return sendInternalServerError(res, "bulk-delete failed", error);
  }
});

router.delete("/admin/users/:id", authenticateToken, authorizeAdmin, require2FA, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUserId = req.params.id;
    const callerId = req.user?.uid;
    const callerRole = req.user?.role || "admin";

    if (!areValidUserIds([targetUserId])) return res.status(400).json({ error: "Identifiant utilisateur invalide." });
    if (callerId && callerId === targetUserId) return res.status(400).json({ error: "Action interdite : vous ne pouvez pas supprimer votre propre compte." });

    const [targetDoc, targetAuthRecord] = await Promise.all([
      db.collection("users").doc(targetUserId).get(),
      admin.auth().getUser(targetUserId).catch(() => null),
    ]);
    if (!targetDoc.exists) return res.status(404).json({ error: "Utilisateur introuvable." });

    const targetRole = pickHighestRole(targetDoc.data()?.role, targetAuthRecord?.customClaims);
    const check = assertAdminCanMutateTargetRole(callerId, callerRole, targetUserId, targetRole);
    if (!check.allowed) return res.status(check.status).json({ error: check.error });

    // 3. Supprimer le compte Auth (ou désactiver + révoquer en fallback)
    try {
      await admin.auth().deleteUser(targetUserId);
    } catch (authErr: unknown) {
      safeLogger.warn("Failed or skipped Firebase Auth deleteUser (attempting disable fallback)", {
        targetUserId,
        err: authErr instanceof Error ? authErr.message : String(authErr),
      });
      try {
        await admin.auth().updateUser(targetUserId, { disabled: true });
        await admin.auth().revokeRefreshTokens(targetUserId);
      } catch {
        // ignore if not present in Auth
      }
    }

    // 4. Supprimer le document Firestore et invalider le cache
    await db.collection("users").doc(targetUserId).delete();
    clearUserProfileCache(targetUserId);

    try {
      await admin.auth().revokeRefreshTokens(targetUserId);
    } catch {
      // Ignored
    }

    await db.collection("audit_logs").add({
      type: "USER_MANAGEMENT",
      action: "DELETE_USER",
      targetUserId,
      targetRole,
      adminId: callerId || "admin",
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, message: "Utilisateur supprimé avec succès." });
  } catch (error: unknown) {
    return sendInternalServerError(res, "delete user failed", error);
  }
});

export default router;
