import type { Transaction } from "firebase-admin/firestore";
import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { withFirestoreDeadline } from "../../../utils/firestoreDeadline";

export const STUDIO_TX_DEADLINE_MS = 15_000;
export const STUDIO_OWNERSHIP_DEADLINE_MS = 4_000;
export const STUDIO_TX_MAX_ATTEMPTS = 2;
export const STUDIO_DRAFT_MERGE_FIELDS = ["sellerId", "draft", "updatedAt"] as const;
const SLOW_TX_WARN_MS = 4_000;

/**
 * Runs a Firestore transaction for Store Studio with bounded retries, an explicit
 * deadline (leaving headroom under the client 20s fetch abort), and slow/retry telemetry.
 */
export async function runStudioTransaction<T>(
  operationLabel: string,
  sellerId: string,
  updateFunction: (transaction: Transaction) => Promise<T>,
  options?: { maxAttempts?: number; timeoutMs?: number }
): Promise<T> {
  const maxAttempts = options?.maxAttempts ?? STUDIO_TX_MAX_ATTEMPTS;
  const timeoutMs = options?.timeoutMs ?? STUDIO_TX_DEADLINE_MS;
  const startedAt = Date.now();
  let attempts = 0;

  try {
    const result = await withFirestoreDeadline(
      db.runTransaction(
        async (transaction) => {
          attempts += 1;
          return await updateFunction(transaction);
        },
        { maxAttempts }
      ),
      timeoutMs,
      operationLabel
    );

    const durationMs = Date.now() - startedAt;
    if (attempts > 1 || durationMs >= SLOW_TX_WARN_MS) {
      safeLogger.warn(`[StoreStudio] Slow or retried transaction (${operationLabel})`, {
        sellerId,
        attempts,
        durationMs,
      });
    }
    return result;
  } catch (err: unknown) {
    const durationMs = Date.now() - startedAt;
    safeLogger.warn(`[StoreStudio] Transaction failed (${operationLabel})`, {
      sellerId,
      attempts,
      durationMs,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
