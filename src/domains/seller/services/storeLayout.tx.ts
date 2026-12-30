import { randomUUID } from "node:crypto";
import type { Transaction } from "firebase-admin/firestore";
import { db } from "../../../config/firebase-admin";
import { resolveFirestorePreferRest } from "../../../config/firestoreDatabase";
import { safeLogger } from "../../../utils/logger";
import { FirestoreTimeoutError } from "../../../utils/firestoreDeadline";
import { getRecentFirestoreWireError } from "../../../utils/firestoreWireMonitor";
import { getRequestContext, runWithRequestContext } from "../../../utils/requestContext";
import { inspectSectionsInlineMedia } from "../../../security/studioInlineMediaGuard";
import { extractFirestoreErrorCode, inspectDraftPayloadBloat, observeLateTxSettlement } from "./storeLayout.diagnostics";

export const STUDIO_TX_DEADLINE_MS = 15_000;
export const STUDIO_TX_ATTEMPT_TIMEOUT_MS = 10_500;
export const STUDIO_OWNERSHIP_DEADLINE_MS = 4_000;
export const STUDIO_TX_MAX_ATTEMPTS = 2;
export const MAX_DRAFT_PAYLOAD_BYTES = 800_000;
export const MAX_LAYOUT_DOC_BYTES = 950_000;
export const STUDIO_DRAFT_MERGE_FIELDS = ["sellerId", "draft", "updatedAt"] as const;
const SLOW_TX_WARN_MS = 4_000;
const MIN_RETRY_BUDGET_MS = 2_000;

export type StudioTxPhase = "begin" | "read" | "write" | "commit";

export interface StudioTxControl {
  readonly isAborted: () => boolean;
  readonly setPhase: (phase: StudioTxPhase) => void;
  readonly assertActive: () => void;
  readonly setMeta?: (extra: Record<string, unknown>) => void;
}

export interface StudioTransactionOptions {
  maxAttempts?: number;
  timeoutMs?: number;
  attemptTimeoutMs?: number;
  retryOnTimeout?: boolean;
  meta?: Record<string, unknown>;
}

/** Deterministic key-sorted JSON serialization for Firestore round-trip equality checks. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? "null" : stableStringify(item))).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).filter((k) => record[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`).join(",")}}`;
}

export function prepareDraftPayload(cleanSections: unknown, incomingPuck: Record<string, unknown> | undefined) {
  const incomingSectionsJson = stableStringify(cleanSections);
  const incomingPuckJson = stableStringify(incomingPuck ?? null);
  const sectionsBytes = Buffer.byteLength(incomingSectionsJson, "utf8");
  const puckBytes = Buffer.byteLength(incomingPuckJson, "utf8");
  let largestSectionBytes = 0;
  let largestSectionType: string | undefined;
  if (Array.isArray(cleanSections)) {
    for (const sec of cleanSections) {
      const size = Buffer.byteLength(stableStringify(sec), "utf8");
      if (size > largestSectionBytes) {
        largestSectionBytes = size;
        largestSectionType = typeof (sec as { type?: unknown })?.type === "string"
          ? String((sec as { type: string }).type)
          : undefined;
      }
    }
  }
  const mediaDiag = inspectSectionsInlineMedia(cleanSections);
  const mediaMeta = {
    hasInlineDataUri: mediaDiag.hasInlineDataUri || incomingSectionsJson.includes("data:image/"),
    hasOversizedInlineDataUri: mediaDiag.hasOversizedInlineDataUri,
    inlineDataUriCount: mediaDiag.inlineDataUriCount,
    oversizedDataUriCount: mediaDiag.oversizedDataUriCount,
    inlineDataUriBytes: mediaDiag.inlineDataUriBytes,
    duplicateOversizedFieldCount: mediaDiag.duplicateOversizedFieldCount,
    ...(mediaDiag.largestFieldKey ? { largestFieldKey: mediaDiag.largestFieldKey } : {}),
    ...(mediaDiag.largestFieldPath ? { largestFieldPath: mediaDiag.largestFieldPath } : {}),
    ...(mediaDiag.largestFieldBytes > 0 ? { largestFieldBytes: mediaDiag.largestFieldBytes } : {}),
    ...(mediaDiag.largestFieldMime ? { largestFieldMime: mediaDiag.largestFieldMime } : {}),
  };
  const payloadDiag = inspectDraftPayloadBloat(cleanSections, sectionsBytes, puckBytes);
  if (sectionsBytes + puckBytes > MAX_DRAFT_PAYLOAD_BYTES) {
    throw new Error(`Le brouillon dépasse la taille maximale autorisée (${Math.round(MAX_DRAFT_PAYLOAD_BYTES / 1000)} Ko). Allégez vos sections ou supprimez les images intégrées.`);
  }
  return { incomingSectionsJson, incomingPuckJson, sectionsBytes, puckBytes, largestSectionBytes, largestSectionType, hasInlineDataUri: mediaMeta.hasInlineDataUri, mediaMeta, payloadDiag };
}

/** Guards the full store_layouts/{sellerId} document (draft + published) under Firestore's 1 MiB limit. */
export function assertTotalLayoutDocSize(draftVersion: unknown, existingPublished: unknown): void {
  const totalBytes =
    Buffer.byteLength(stableStringify(draftVersion), "utf8") +
    Buffer.byteLength(stableStringify(existingPublished ?? null), "utf8");
  if (totalBytes > MAX_LAYOUT_DOC_BYTES) {
    throw new Error(`Le document boutique complet (brouillon + publié) dépasse la limite Firestore (${Math.round(MAX_LAYOUT_DOC_BYTES / 1000)} Ko). Allégez vos sections ou supprimez les images intégrées.`);
  }
}

/**
 * Runs a Firestore transaction for Store Studio with bounded retries, an explicit
 * deadline (leaving headroom under the client 20s fetch abort), phase tracking,
 * commit-phase timer extension (no competing retry), and late-settlement logging.
 */
export async function runStudioTransaction<T>(
  operationLabel: string,
  sellerId: string,
  updateFunction: (transaction: Transaction, control: StudioTxControl) => Promise<T>,
  options?: StudioTransactionOptions
): Promise<T> {
  const maxAttempts = options?.maxAttempts ?? STUDIO_TX_MAX_ATTEMPTS;
  const totalTimeoutMs = options?.timeoutMs ?? STUDIO_TX_DEADLINE_MS;
  const retryOnTimeout = Boolean(options?.retryOnTimeout);
  const meta = options?.meta;
  const extraMeta: Record<string, unknown> = {};
  const startedAt = Date.now();
  const existingCtx = getRequestContext();
  const txRequestId = existingCtx?.requestId || `tx_${randomUUID()}`;
  let attempts = 0;
  let activeAttemptId = 0;
  let lastPhase: StudioTxPhase = "begin";
  let commitStartedAt: number | null = null;
  const transport = resolveFirestorePreferRest(Boolean(process.env.VITEST || process.env.FIRESTORE_EMULATOR_HOST)) ? "rest" : "grpc";
  const getCombinedMeta = (): Record<string, unknown> => {
    const wire = getRecentFirestoreWireError(startedAt, { requestId: txRequestId, strictRequestIdMatch: true });
    return {
      transport,
      ...meta,
      ...extraMeta,
      ...(commitStartedAt !== null ? { commitWaitMs: Date.now() - commitStartedAt } : {}),
      ...(wire ? { wireError: { method: wire.method, code: wire.code, isQuotaError: wire.isQuotaError, summary: wire.summary } } : {}),
    };
  };

  const runAttempt = async (
    budgetMs: number,
    allowCommitExtend: boolean
  ): Promise<{ ok: true; value: T } | { ok: false; timedOut: true; phase: StudioTxPhase }> => {
    const attemptId = ++activeAttemptId;
    let aborted = false;
    let settled = false;
    let phase: StudioTxPhase = "begin";
    let timer: ReturnType<typeof setTimeout> | null = null;
    let resolveTimeout: ((value: { ok: false; timedOut: true; phase: StudioTxPhase }) => void) | null = null;

    const scheduleTimer = (delayMs: number) => {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        if (settled || aborted) return;
        if (attemptId === activeAttemptId) lastPhase = phase;
        aborted = true;
        observeLateTxSettlement(txPromise, (msg, data) => safeLogger.warn(msg, data), operationLabel, sellerId, () => attempts, phase, startedAt, getCombinedMeta);
        resolveTimeout?.({ ok: false, timedOut: true, phase });
      }, Math.max(0, delayMs));
    };

    const setPhase = (next: StudioTxPhase) => {
      phase = next;
      if (attemptId === activeAttemptId && !aborted) lastPhase = next;
      if (next === "commit" && commitStartedAt === null) {
        commitStartedAt = Date.now();
        if (allowCommitExtend && !aborted && !settled) {
          scheduleTimer(totalTimeoutMs - (Date.now() - startedAt));
        }
      }
    };
    const assertActive = () => {
      if (aborted) throw new FirestoreTimeoutError(operationLabel, totalTimeoutMs);
    };
    const setMeta = (extra: Record<string, unknown>) => {
      Object.assign(extraMeta, extra);
    };
    const control: StudioTxControl = { isAborted: () => aborted, setPhase, assertActive, setMeta };

    const invokeTx = () =>
      db.runTransaction(
        async (transaction) => {
          attempts += 1;
          assertActive();
          setPhase("read");
          const result = await updateFunction(transaction, control);
          assertActive();
          setPhase("commit");
          return result;
        },
        { maxAttempts }
      );
    const txPromise = existingCtx
      ? invokeTx()
      : (runWithRequestContext(
          { requestId: txRequestId, method: "TX", path: operationLabel, startTime: startedAt, userId: sellerId },
          invokeTx
        ) as Promise<T>);

    const timerPromise = new Promise<{ ok: false; timedOut: true; phase: StudioTxPhase }>((resolve) => {
      resolveTimeout = resolve;
      scheduleTimer(budgetMs);
    });

    try {
      const raced = await Promise.race([txPromise.then((value) => ({ ok: true as const, value })), timerPromise]);
      settled = true;
      return raced;
    } finally {
      settled = true;
      if (timer !== null) clearTimeout(timer);
    }
  };

  try {
    const firstBudget = retryOnTimeout
      ? Math.min(options?.attemptTimeoutMs ?? STUDIO_TX_ATTEMPT_TIMEOUT_MS, totalTimeoutMs)
      : totalTimeoutMs;
    const first = await runAttempt(firstBudget, firstBudget < totalTimeoutMs);
    let finalResult: T;

    if (first.ok) {
      finalResult = first.value;
    } else {
      const remainingMs = totalTimeoutMs - (Date.now() - startedAt);
      if (!retryOnTimeout || first.phase === "commit" || remainingMs < MIN_RETRY_BUDGET_MS) {
        const wire = first.phase === "commit" ? getRecentFirestoreWireError(startedAt, { requestId: txRequestId, strictRequestIdMatch: true }) : null;
        if (wire?.isQuotaError) {
          throw Object.assign(new Error(`RESOURCE_EXHAUSTED: Quota d'écriture Firebase dépassé (${wire.summary}).`), { code: 8 });
        }
        throw new FirestoreTimeoutError(operationLabel, totalTimeoutMs);
      }
      safeLogger.warn(`⚠️ [StoreStudio] Transaction attempt timed out, retrying once (${operationLabel})`, {
        sellerId, attempts, phase: lastPhase, durationMs: Date.now() - startedAt, remainingMs, ...getCombinedMeta(),
      });
      const second = await runAttempt(remainingMs, false);
      if (!second.ok) throw new FirestoreTimeoutError(operationLabel, totalTimeoutMs);
      finalResult = second.value;
    }

    const durationMs = Date.now() - startedAt;
    if (attempts > 1 || durationMs >= SLOW_TX_WARN_MS) {
      safeLogger.warn(`⚠️ [StoreStudio] Slow or retried transaction (${operationLabel})`, {
        sellerId, attempts, phase: lastPhase, durationMs, ...getCombinedMeta(),
      });
    }
    return finalResult;
  } catch (err: unknown) {
    const code = extractFirestoreErrorCode(err);
    safeLogger.warn(`⚠️ [StoreStudio] Transaction failed (${operationLabel})`, {
      sellerId, attempts, phase: lastPhase, durationMs: Date.now() - startedAt,
      ...(code !== undefined ? { code } : {}),
      ...getCombinedMeta(),
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
