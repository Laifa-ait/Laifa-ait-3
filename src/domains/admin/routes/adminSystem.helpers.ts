import { Response } from "express";
import { safeLogger } from "../../../utils/logger";

export function sendInternalServerError(res: Response, context: string, err: unknown): Response {
  safeLogger.error(`[AdminSystem] ${context}`, {
    err: err instanceof Error ? err.message : String(err),
  });
  return res.status(500).json({ error: "Erreur interne du serveur" });
}

export const SENSITIVE_PII_KEYS = new Set([
  "rib",
  "documents",
  "nif",
  "nifNumber",
  "nifTaxId",
  "nis",
  "commercialRegister",
  "rcNumber",
  "artisanCardNumber",
  "twoFactorSecret",
  "mfa",
  "soldes",
  "balance",
  "internalNotes",
]);

export function sanitizeAdminUserProjection(
  docId: string,
  data: Record<string, unknown>
): Record<string, unknown> {
  const safeData: Record<string, unknown> = { id: docId };
  for (const [k, v] of Object.entries(data)) {
    const lowerKey = k.toLowerCase();
    if (!SENSITIVE_PII_KEYS.has(k) && !lowerKey.startsWith("nif")) {
      safeData[k] = v;
    }
  }
  return safeData;
}

export const ALLOWED_CAPABILITIES = [
  "property_owner",
  "artisan",
  "real_estate_pro",
  "seller",
  "delivery_agent",
  "verified_buyer",
  "support_agent",
  "marketing_manager",
] as const;

const ADMIN_ROLE_WEIGHT: Record<string, number> = {
  buyer: 1,
  seller: 1,
  artisan: 1,
  property_owner: 1,
  admin: 2,
  superadmin: 3,
};

export function assertAdminCanMutateTargetRole(
  callerId: string | undefined,
  callerRole: string,
  targetUserId: string,
  targetRole: string
): { allowed: true } | { allowed: false; status: 400 | 403; error: string } {
  if (callerId && callerId === targetUserId) {
    return {
      allowed: false,
      status: 400,
      error: "Action interdite : vous ne pouvez pas supprimer votre propre compte.",
    };
  }
  const callerWeight = ADMIN_ROLE_WEIGHT[callerRole] || 1;
  const targetWeight = ADMIN_ROLE_WEIGHT[targetRole] || 1;
  if (targetWeight >= callerWeight && callerRole !== "superadmin") {
    return {
      allowed: false,
      status: 403,
      error: "Action interdite : vous n'avez pas l'autorisation d'agir sur un rôle supérieur ou équivalent.",
    };
  }
  if (targetRole === "superadmin" && callerRole === "superadmin") {
    return {
      allowed: false,
      status: 403,
      error: "Action interdite : impossible de supprimer un superadministrateur.",
    };
  }
  return { allowed: true };
}
