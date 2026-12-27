import crypto from "crypto";
import { admin } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { withFirestoreDeadline } from "../../../utils/firestoreDeadline";
import { parseBase64ImageDataUri } from "../../product/productMediaValidator";

const DEFAULT_FALLBACK_BUCKET = "original-micron-7sjh2.firebasestorage.app";
const MIN_OFFLOAD_DATA_URI_CHARS = 4_096;
const OFFLOAD_DEADLINE_MS = 5_000;
const MAX_UNIQUE_UPLOADS_PER_SAVE = 8;

function resolveBucketName(): string {
  const fromEnv =
    process.env.FIREBASE_STORAGE_BUCKET?.trim() ||
    process.env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  if (fromEnv) return fromEnv;
  const appBucket = admin.apps[0]?.options?.storageBucket;
  if (typeof appBucket === "string" && appBucket.trim()) return appBucket.trim();
  return DEFAULT_FALLBACK_BUCKET;
}

function buildDownloadUrl(bucketName: string, storagePath: string, downloadToken: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucketName)}/o/${encodeURIComponent(storagePath)}?alt=media&token=${encodeURIComponent(downloadToken)}`;
}

export interface MediaOffloadSummary {
  replacedSlots: number;
  uniqueUploaded: number;
  reusedExisting: number;
  bytesFreed: number;
  failedUploads: number;
}

export interface MediaOffloadAdapter {
  uploadOrReuseImage: (params: {
    storagePath: string;
    buffer: Buffer;
    contentType: string;
  }) => Promise<{ url: string; reused: boolean }>;
}

function sanitizePathSegment(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
  return cleaned || "seller";
}

function createDefaultMediaOffloadAdapter(): MediaOffloadAdapter {
  const bucketName = resolveBucketName();
  const bucket = admin.storage().bucket(bucketName);

  return {
    async uploadOrReuseImage({ storagePath, buffer, contentType }) {
      const file = bucket.file(storagePath);
      const [exists] = await file.exists();
      if (exists) {
        const [meta] = await file.getMetadata().catch(() => [null]);
        const existingTokens = String(meta?.metadata?.firebaseStorageDownloadTokens || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        if (existingTokens[0]) {
          return {
            url: buildDownloadUrl(bucketName, storagePath, existingTokens[0]),
            reused: true,
          };
        }
      }
      const downloadToken = crypto.randomUUID();
      await file.save(buffer, {
        resumable: false,
        metadata: {
          contentType,
          cacheControl: "public, max-age=31536000, immutable",
          metadata: { firebaseStorageDownloadTokens: downloadToken },
        },
      });
      return {
        url: buildDownloadUrl(bucketName, storagePath, downloadToken),
        reused: false,
      };
    },
  };
}

function collectLargeRasterDataUris(value: unknown, out: Set<string>, depth = 0): void {
  if (depth > 10 || value === null || value === undefined) return;
  if (typeof value === "string") {
    if (
      value.length >= MIN_OFFLOAD_DATA_URI_CHARS &&
      /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,/i.test(value.trim())
    ) {
      out.add(value);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectLargeRasterDataUris(item, out, depth + 1));
    return;
  }
  if (typeof value === "object") {
    for (const entry of Object.values(value as Record<string, unknown>)) {
      collectLargeRasterDataUris(entry, out, depth + 1);
    }
  }
}

function replaceDataUrisDeep<T>(value: T, replacements: Map<string, string>, counter: { count: number; bytes: number }, depth = 0): T {
  if (depth > 10 || value === null || value === undefined) return value;
  if (typeof value === "string") {
    const replacement = replacements.get(value);
    if (replacement) {
      counter.count += 1;
      counter.bytes += Math.max(0, Buffer.byteLength(value, "utf8") - Buffer.byteLength(replacement, "utf8"));
      return replacement as unknown as T;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => replaceDataUrisDeep(item, replacements, counter, depth + 1)) as unknown as T;
  }
  if (typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      next[key] = replaceDataUrisDeep(entry, replacements, counter, depth + 1);
    }
    return next as T;
  }
  return value;
}

/**
 * Automatically offloads large inline raster Base64 images in Studio sections to Firebase Storage
 * (deduplicated by SHA-256 hash) before entering Firestore transactions.
 * Fail-open: leaves values intact if Storage is unavailable or exceeds the deadline.
 */
export async function offloadInlineBase64FromSections<T>(
  sellerId: string,
  sections: T,
  adapter?: MediaOffloadAdapter
): Promise<{ sections: T; summary: MediaOffloadSummary | null }> {
  const candidates = new Set<string>();
  collectLargeRasterDataUris(sections, candidates);
  if (candidates.size === 0) {
    return { sections, summary: null };
  }

  const safeSellerId = sanitizePathSegment(sellerId);
  const resolvedAdapter = adapter ?? createDefaultMediaOffloadAdapter();
  const replacements = new Map<string, string>();
  const urlByHash = new Map<string, string>();
  let uniqueUploaded = 0;
  let reusedExisting = 0;
  let failedUploads = 0;

  const uniqueList = Array.from(candidates).slice(0, MAX_UNIQUE_UPLOADS_PER_SAVE);
  for (const rawUri of uniqueList) {
    const parsed = parseBase64ImageDataUri(rawUri.trim());
    if (!parsed.ok) {
      failedUploads += 1;
      safeLogger.warn("⚠️ [StoreStudio] Skipping invalid inline base64 image", {
        sellerId,
        err: parsed.error,
      });
      continue;
    }
    const { sha256Short, extension, buffer, mimeType } = parsed.data;
    const cachedUrl = urlByHash.get(sha256Short);
    if (cachedUrl) {
      replacements.set(rawUri, cachedUrl);
      continue;
    }
    const storagePath = `shops/${safeSellerId}/studio_migrated_${sha256Short}.${extension}`;
    try {
      const outcome = await withFirestoreDeadline(
        resolvedAdapter.uploadOrReuseImage({
          storagePath,
          buffer,
          contentType: mimeType,
        }),
        OFFLOAD_DEADLINE_MS,
        "studio.mediaOffload"
      );
      urlByHash.set(sha256Short, outcome.url);
      replacements.set(rawUri, outcome.url);
      if (outcome.reused) reusedExisting += 1;
      else uniqueUploaded += 1;
    } catch (err: unknown) {
      failedUploads += 1;
      safeLogger.warn("⚠️ [StoreStudio] Inline base64 offload skipped (fail-open)", {
        sellerId,
        storagePath,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }

  if (replacements.size === 0) {
    return {
      sections,
      summary: { replacedSlots: 0, uniqueUploaded, reusedExisting, bytesFreed: 0, failedUploads },
    };
  }

  const counter = { count: 0, bytes: 0 };
  const nextSections = replaceDataUrisDeep(sections, replacements, counter);
  const summary: MediaOffloadSummary = {
    replacedSlots: counter.count,
    uniqueUploaded,
    reusedExisting,
    bytesFreed: counter.bytes,
    failedUploads,
  };
  safeLogger.info(`[StoreStudio] 🟢 Offloaded ${summary.replacedSlots} inline base64 slot(s) for seller ${sellerId}`, {
    ...summary,
  });
  return { sections: nextSections, summary };
}
