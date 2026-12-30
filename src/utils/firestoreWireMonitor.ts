import { setLogFunction } from "firebase-admin/firestore";
import { safeLogger } from "./logger";
import { getRequestContext } from "./requestContext";

export interface FirestoreWireEvent {
  readonly timestamp: number;
  readonly method: string;
  readonly requestTag: string;
  readonly requestId?: string;
  readonly code?: number | string;
  readonly summary: string;
  readonly isQuotaError: boolean;
}

const MAX_RECENT_EVENTS = 20;
const recentEvents: FirestoreWireEvent[] = [];
let installed = false;

const TRACKED_LINE_RE =
  /Received error:|Retrying transaction after error:|Transaction not eligible for retry|Best effort to rollback failed|Rolling back transaction after callback error:/i;

const GRPC_CODE_NAMES: Readonly<Record<string, number>> = {
  DEADLINE_EXCEEDED: 4,
  RESOURCE_EXHAUSTED: 8,
  ABORTED: 10,
  INTERNAL: 13,
  UNAVAILABLE: 14,
  UNAUTHENTICATED: 16,
  PERMISSION_DENIED: 7,
};

const SAFE_SUMMARY_TOKENS: readonly string[] = [
  "RESOURCE_EXHAUSTED",
  "DEADLINE_EXCEEDED",
  "ABORTED",
  "UNAVAILABLE",
  "INTERNAL",
  "PERMISSION_DENIED",
  "UNAUTHENTICATED",
  "Quota exceeded",
  "Free daily",
  "Transaction not eligible for retry",
  "Retrying transaction after error",
  "Rolling back transaction after callback error",
  "Best effort to rollback failed",
  "too much contention",
  "Received error",
  "timeout",
];

const SAFE_METHOD_RE = /^[A-Za-z0-9._-]{1,64}$/;
const SAFE_TAG_RE = /^[A-Za-z0-9._-]{1,40}$/;

function sanitizeWireSummary(raw: string, code?: number | string): string {
  const matched: string[] = [];
  if (code !== undefined) matched.push(`code=${code}`);
  for (const token of SAFE_SUMMARY_TOKENS) {
    if (raw.toLowerCase().includes(token.toLowerCase())) {
      matched.push(token);
    }
  }
  return matched.length > 0 ? matched.join(" | ").slice(0, 180) : "firestore_wire_error";
}

function extractWireCode(text: string): number | string | undefined {
  const numMatch = text.match(/(?:code['"]?\s*[:=]\s*|status\s+|Error:\s*)(\d{1,2})\b/i);
  if (numMatch) return Number(numMatch[1]);
  for (const [name, num] of Object.entries(GRPC_CODE_NAMES)) {
    if (text.includes(name)) return num;
  }
  return undefined;
}

/** Parses a raw @google-cloud/firestore log line; returns null for non-error/non-retry chatter. */
export function parseFirestoreWireLine(raw: string, now = Date.now(), requestId?: string): FirestoreWireEvent | null {
  if (!raw || !TRACKED_LINE_RE.test(raw)) return null;
  const headerMatch = raw.match(/Firestore \([^)]*\)\s+\S+\s+(\S+)\s+\[([^\]]+)\]:\s*([\s\S]*)$/);
  const rawTag = headerMatch?.[1] || "unknown";
  const rawMethod = headerMatch?.[2] || "firestore";
  const requestTag = SAFE_TAG_RE.test(rawTag) ? rawTag : "unknown";
  const method = SAFE_METHOD_RE.test(rawMethod) ? rawMethod : "firestore";
  const detail = headerMatch?.[3] || raw;
  const code = extractWireCode(detail);
  const summary = sanitizeWireSummary(detail, code);
  const isQuotaError = code === 8 || /RESOURCE_EXHAUSTED|Quota exceeded|Free daily/i.test(summary);
  return {
    timestamp: now,
    method,
    requestTag,
    ...(requestId ? { requestId } : {}),
    ...(code !== undefined ? { code } : {}),
    summary,
    isQuotaError,
  };
}

function recordEvent(event: FirestoreWireEvent): void {
  recentEvents.push(event);
  if (recentEvents.length > MAX_RECENT_EVENTS) recentEvents.shift();
}

/** Installs a strictly sanitized error-only Firestore wire logger once per process. */
export function initFirestoreWireMonitor(): void {
  if (installed) return;
  installed = true;
  try {
    setLogFunction((line: string) => {
      const event = parseFirestoreWireLine(line, Date.now(), getRequestContext()?.requestId);
      if (!event) return;
      recordEvent(event);
      safeLogger.warn("[Firestore Wire] ⚠️ SDK error/retry observed", {
        method: event.method,
        requestTag: event.requestTag,
        ...(event.requestId ? { requestId: event.requestId } : {}),
        ...(event.code !== undefined ? { code: event.code } : {}),
        isQuotaError: event.isQuotaError,
        summary: event.summary,
      });
    });
  } catch (err: unknown) {
    safeLogger.warn("[Firestore Wire] ⚠️ Could not attach SDK log monitor", {
      err: err instanceof Error ? err.message : String(err),
    });
  }
}

export interface WireErrorLookupOptions {
  requestId?: string;
  strictRequestIdMatch?: boolean;
}

/** Returns the newest Firestore wire error recorded at or after `sinceMs`, optionally scoped to a requestId. */
export function getRecentFirestoreWireError(
  sinceMs: number,
  options?: WireErrorLookupOptions
): FirestoreWireEvent | null {
  const targetRequestId = options?.requestId;
  const strict = Boolean(options?.strictRequestIdMatch);
  for (let i = recentEvents.length - 1; i >= 0; i -= 1) {
    const candidate = recentEvents[i];
    if (!candidate || candidate.timestamp < sinceMs) continue;
    if (strict) {
      if (!targetRequestId || candidate.requestId !== targetRequestId) continue;
    } else if (targetRequestId && candidate.requestId && candidate.requestId !== targetRequestId) {
      continue;
    }
    return candidate;
  }
  return null;
}

/** Test helper to clear captured wire events. */
export function clearFirestoreWireEventsForTesting(): void {
  recentEvents.length = 0;
}
