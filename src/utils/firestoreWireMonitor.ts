import { setLogFunction } from "firebase-admin/firestore";
import { safeLogger } from "./logger";

export interface FirestoreWireEvent {
  readonly timestamp: number;
  readonly method: string;
  readonly requestTag: string;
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

function sanitizeWireSummary(raw: string): string {
  // Strip any JSON payloads or long base64-like tokens to avoid leaking document contents or PII.
  const withoutJson = raw.replace(/\{[\s\S]*$/g, "{…}").replace(/"[^"]{80,}"/g, '"[redacted]"');
  return withoutJson.replace(/\s+/g, " ").trim().slice(0, 220);
}

function extractWireCode(text: string): number | string | undefined {
  const numMatch = text.match(/(?:code['"]?\s*[:=]\s*|status\s+)(\d{1,2})\b/i);
  if (numMatch) return Number(numMatch[1]);
  for (const [name, num] of Object.entries(GRPC_CODE_NAMES)) {
    if (text.includes(name)) return num;
  }
  return undefined;
}

/** Parses a raw @google-cloud/firestore log line; returns null for non-error/non-retry chatter. */
export function parseFirestoreWireLine(raw: string, now = Date.now()): FirestoreWireEvent | null {
  if (!raw || !TRACKED_LINE_RE.test(raw)) return null;
  const headerMatch = raw.match(/Firestore \([^)]*\)\s+\S+\s+(\S+)\s+\[([^\]]+)\]:\s*([\s\S]*)$/);
  const requestTag = headerMatch?.[1] || "unknown";
  const method = headerMatch?.[2] || "firestore";
  const detail = headerMatch?.[3] || raw;
  const code = extractWireCode(detail);
  const summary = sanitizeWireSummary(detail);
  const isQuotaError =
    code === 8 || /RESOURCE_EXHAUSTED|Quota exceeded|Free daily/i.test(summary);
  return { timestamp: now, method, requestTag, ...(code !== undefined ? { code } : {}), summary, isQuotaError };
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
      const event = parseFirestoreWireLine(line);
      if (!event) return;
      recordEvent(event);
      safeLogger.warn("[Firestore Wire] ⚠️ SDK error/retry observed", {
        method: event.method,
        requestTag: event.requestTag,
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

/** Returns the newest Firestore wire error recorded at or after `sinceMs`. */
export function getRecentFirestoreWireError(sinceMs: number): FirestoreWireEvent | null {
  for (let i = recentEvents.length - 1; i >= 0; i -= 1) {
    const candidate = recentEvents[i];
    if (candidate && candidate.timestamp >= sinceMs) return candidate;
  }
  return null;
}

/** Test helper to clear captured wire events. */
export function clearFirestoreWireEventsForTesting(): void {
  recentEvents.length = 0;
}
