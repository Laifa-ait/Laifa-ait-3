import { ArtisanStatus } from "../../types/artisan";

const DOC_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

export const VALID_ARTISAN_STATUSES: readonly ArtisanStatus[] = [
  "pending",
  "under_review",
  "approved",
  "rejected",
  "suspended",
  "blocked",
];

export function isValidArtisanDocId(id: unknown): id is string {
  return typeof id === "string" && DOC_ID_REGEX.test(id);
}

export function isValidArtisanStatus(value: unknown): value is ArtisanStatus {
  return typeof value === "string" && VALID_ARTISAN_STATUSES.includes(value as ArtisanStatus);
}

export function isSafeHttpOrRelativeUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function sanitizeMediaUrlList(urls: unknown, maxItems = 6): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .filter((entry): entry is string => isSafeMediaUrl(entry))
    .map((entry) => entry.trim())
    .slice(0, maxItems);
}

const AD_EVENT_DEDUP_WINDOW_MS = 30_000;
const AD_EVENT_CACHE_MAX_KEYS = 2000;
const adEventThrottleMap = new Map<string, number>();

export function allowAdEventByRateLimit(
  clientKey: string,
  campaignId: string,
  eventType: "impression" | "click" | "lead"
): boolean {
  const now = Date.now();
  const compositeKey = `${clientKey}:${campaignId}:${eventType}`;
  const lastSeen = adEventThrottleMap.get(compositeKey);
  if (lastSeen && now - lastSeen < AD_EVENT_DEDUP_WINDOW_MS) {
    return false;
  }

  if (adEventThrottleMap.size >= AD_EVENT_CACHE_MAX_KEYS) {
    for (const [k, ts] of adEventThrottleMap.entries()) {
      if (now - ts >= AD_EVENT_DEDUP_WINDOW_MS) {
        adEventThrottleMap.delete(k);
      }
    }
    if (adEventThrottleMap.size >= AD_EVENT_CACHE_MAX_KEYS) {
      adEventThrottleMap.clear();
    }
  }

  adEventThrottleMap.set(compositeKey, now);
  return true;
}

export function resetAdEventRateLimitForTests(): void {
  adEventThrottleMap.clear();
}
