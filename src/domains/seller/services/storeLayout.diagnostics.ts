import { inspectSectionsInlineMedia } from "../../../security/studioInlineMediaGuard";
import type { StoreLayoutVersion } from "../customPage.types";

export interface DraftPayloadDiagnostics {
  topSectionId?: string;
  topSectionType?: string;
  topSectionBytes?: number;
  topFieldPath?: string;
  topFieldBytes?: number;
  inlineDataUriCount: number;
  inlineDataUriBytes: number;
}

const BLOAT_THRESHOLD_BYTES = 120_000;
const MISMATCH_FLOOR_BYTES = 40_000;

function measureUtf8(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value) ?? "null", "utf8");
}

function scanValueForLargestFieldAndDataUris(
  value: unknown,
  path: string,
  state: {
    topFieldPath: string;
    topFieldBytes: number;
    inlineDataUriCount: number;
    inlineDataUriBytes: number;
  },
  depth = 0
): void {
  if (depth > 8 || value === null || value === undefined) return;
  if (typeof value === "string") {
    const bytes = Buffer.byteLength(value, "utf8");
    if (bytes > state.topFieldBytes) {
      state.topFieldBytes = bytes;
      state.topFieldPath = path;
    }
    if (value.startsWith("data:image/")) {
      state.inlineDataUriCount += 1;
      state.inlineDataUriBytes += bytes;
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      scanValueForLargestFieldAndDataUris(item, `${path}[${idx}]`, state, depth + 1);
    });
    return;
  }
  if (typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      scanValueForLargestFieldAndDataUris(v, path ? `${path}.${k}` : k, state, depth + 1);
    }
  }
}

/**
 * Computes non-sensitive size diagnostics (section IDs, field paths, byte counts only)
 * when a draft payload is unusually large or diverges sharply from its Puck representation.
 */
export function inspectDraftPayloadBloat(
  cleanSections: unknown,
  sectionsBytes: number,
  puckBytes: number
): DraftPayloadDiagnostics | null {
  const isOversized = sectionsBytes > BLOAT_THRESHOLD_BYTES;
  const isSharpMismatch = sectionsBytes > Math.max(puckBytes * 2, MISMATCH_FLOOR_BYTES);
  if (!isOversized && !isSharpMismatch) return null;

  const state = {
    topFieldPath: "",
    topFieldBytes: 0,
    inlineDataUriCount: 0,
    inlineDataUriBytes: 0,
  };
  let topSectionId: string | undefined;
  let topSectionType: string | undefined;
  let topSectionBytes = 0;

  if (Array.isArray(cleanSections)) {
    cleanSections.forEach((entry, idx) => {
      const bytes = measureUtf8(entry);
      const sec = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : null;
      const id = typeof sec?.id === "string" ? sec.id : `idx_${idx}`;
      const type = typeof sec?.type === "string" ? sec.type : "unknown";
      if (bytes > topSectionBytes) {
        topSectionBytes = bytes;
        topSectionId = id;
        topSectionType = type;
      }
      scanValueForLargestFieldAndDataUris(entry, id, state, 0);
    });
  }

  return {
    ...(topSectionId ? { topSectionId, topSectionType, topSectionBytes } : {}),
    ...(state.topFieldPath ? { topFieldPath: state.topFieldPath, topFieldBytes: state.topFieldBytes } : {}),
    inlineDataUriCount: state.inlineDataUriCount,
    inlineDataUriBytes: state.inlineDataUriBytes,
  };
}

export function extractFirestoreErrorCode(err: unknown): string | number | undefined {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === "string" || typeof code === "number" ? code : undefined;
}

export function measureLayoutDocMetrics(
  docExists: boolean,
  readMs: number,
  currentData: { draft?: unknown; published?: unknown } | undefined,
  currentDraftRev: number
): Record<string, unknown> {
  const currentDraftBytes = currentData?.draft ? Buffer.byteLength(JSON.stringify(currentData.draft), "utf8") : 0;
  const publishedBytes = currentData?.published ? Buffer.byteLength(JSON.stringify(currentData.published), "utf8") : 0;
  const pubMedia = publishedBytes > BLOAT_THRESHOLD_BYTES
    ? inspectSectionsInlineMedia((currentData?.published as { sections?: unknown } | undefined)?.sections)
    : null;
  return {
    docExists,
    readMs,
    currentDraftBytes,
    publishedBytes,
    currentDraftRev,
    ...(pubMedia && pubMedia.inlineDataUriCount > 0
      ? { publishedInlineDataUriCount: pubMedia.inlineDataUriCount, publishedInlineDataUriBytes: pubMedia.inlineDataUriBytes }
      : {}),
  };
}

/** Deterministic equality check for draft sections and optional Puck payload. */
export function isDraftContentUnchanged(
  currentDraft: StoreLayoutVersion | undefined,
  incomingSectionsJson: string,
  incomingPuck: Record<string, unknown> | undefined,
  incomingPuckJson: string,
  stableJson: (value: unknown) => string
): boolean {
  if (!currentDraft) return false;
  const puckUnchanged = incomingPuck === undefined || stableJson(currentDraft.puckData ?? null) === incomingPuckJson;
  return puckUnchanged && stableJson(currentDraft.sections ?? []) === incomingSectionsJson;
}

/** Rejects stale draft writes with a CONFLICT_NEWER_VERSION error. */
export function assertDraftRevisionMatches(
  currentDraft: StoreLayoutVersion | undefined,
  currentDraftRev: number,
  options?: { expectedRevision?: number; expectedUpdatedAt?: string }
): void {
  if (typeof options?.expectedRevision === "number" && currentDraftRev > 0 && options.expectedRevision !== currentDraftRev) {
    throw new Error(`Conflit de version (CONFLICT_NEWER_VERSION) : serveur rév. #${currentDraftRev} vs locale #${options.expectedRevision}.`);
  }
  if (options?.expectedUpdatedAt && currentDraft?.updatedAt && options.expectedUpdatedAt !== currentDraft.updatedAt) {
    throw new Error(`Conflit de version (CONFLICT_NEWER_VERSION) : modifié (${currentDraft.updatedAt}).`);
  }
}

/** Evaluates a non-transactional draft pre-read snapshot for fast no-op return or stale conflict rejection. */
export function evaluateDraftPreRead(
  preData: { draft?: StoreLayoutVersion; published?: unknown } | undefined,
  readMs: number,
  incomingSectionsJson: string,
  incomingPuck: Record<string, unknown> | undefined,
  incomingPuckJson: string,
  stableJson: (value: unknown) => string,
  options?: { expectedRevision?: number; expectedUpdatedAt?: string }
): { unchangedDraft: StoreLayoutVersion; metrics: Record<string, unknown> } | null {
  const preRev = preData?.draft?.draftRevision ?? 0;
  if (isDraftContentUnchanged(preData?.draft, incomingSectionsJson, incomingPuck, incomingPuckJson, stableJson)) {
    return { unchangedDraft: preData!.draft!, metrics: measureLayoutDocMetrics(true, readMs, preData, preRev) };
  }
  assertDraftRevisionMatches(preData?.draft, preRev, options);
  return null;
}

export function observeLateTxSettlement<T>(
  txPromise: Promise<T>,
  warn: (message: string, meta: Record<string, unknown>) => void,
  operationLabel: string,
  sellerId: string,
  getAttempts: () => number,
  phase: string,
  startedAt: number,
  getMeta: () => Record<string, unknown>
): void {
  txPromise.then(
    () => {
      warn(`⚠️ [StoreStudio] Late transaction settled after timeout (${operationLabel})`, {
        sellerId, attempts: getAttempts(), phase, elapsedMs: Date.now() - startedAt, ...getMeta(),
      });
    },
    (lateErr: unknown) => {
      const code = extractFirestoreErrorCode(lateErr);
      warn(`⚠️ [StoreStudio] Late transaction rejected after timeout (${operationLabel})`, {
        sellerId, attempts: getAttempts(), phase, elapsedMs: Date.now() - startedAt,
        ...(code !== undefined ? { code } : {}),
        error: lateErr instanceof Error ? lateErr.message : String(lateErr),
        ...getMeta(),
      });
    }
  );
}
