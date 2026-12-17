import type { ApiError } from "../../../../lib/api";

export const LOCAL_BACKUP_DEBOUNCE_MS = 600;
export const QUOTA_COOLDOWN_MS = 60_000;
export const QUOTA_ERROR_MSG =
  "Quota d'écriture Firestore atteint temporairement. Vos modifications restent sauvegardées localement.";

export function isQuotaErrorMatch(status: number | undefined, msg: string): boolean {
  return status === 429 || /QUOTA_EXCEEDED|RESOURCE_EXHAUSTED|Quota limit exceeded|Quota d'écriture/i.test(msg);
}

export function isConflictSaveError(status: number | undefined, msg: string): boolean {
  return status === 409 || msg.includes("CONFLICT_NEWER_VERSION") || msg.includes("Conflit de version");
}

export function isNonRetryableSaveError(apiErr: ApiError | undefined, status: number | undefined, msg: string): boolean {
  return Boolean(
    apiErr?.isTimeout ||
      status === 408 ||
      status === 504 ||
      status === 400 ||
      status === 401 ||
      status === 403 ||
      status === 404 ||
      status === 422 ||
      msg.includes("401") ||
      msg.includes("403") ||
      msg.includes("Non autorisé") ||
      msg.includes("Violation d'accès")
  );
}

export function parseServerRev(msg: string): number | undefined {
  const match = msg.match(/(?:serveur\s+rév\.|rév\.\s+serveur)\s*#(\d+)/i);
  return match && Number.isFinite(Number(match[1])) ? Number(match[1]) : undefined;
}
