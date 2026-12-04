import crypto from "crypto";
import { admin, db, firebaseConfig } from "../../config/firebase-admin";
import { clearProductCatalogCache } from "./controllers/productCatalog.controller";
import { clearProductStoreCache } from "./controllers/productStore.controller";
import { clearProductSearchCache } from "../../services/ProductSearchService";
import { CoreService } from "../../services/CoreService";
import { safeLogger } from "../../utils/logger";
import { parseBase64ImageDataUri } from "./productMediaValidator";
import {
  applyStorageUrlsToProduct,
  collectProductBase64Slots,
  sanitizePathSegment,
} from "./productBase64Patch";

export interface Base64MigrationOptions {
  dryRun?: boolean;
  limit?: number;
  productId?: string;
  adminId?: string;
}

export interface ProductMigrationDetail {
  productId: string;
  sellerId: string;
  status: "dry_run" | "migrated" | "failed";
  base64SlotsFound: number;
  uniqueUploads: number;
  bytesFreed: number;
  error?: string;
}

export interface Base64MigrationReport {
  dryRun: boolean;
  bucketName: string;
  scannedProducts: number;
  affectedProducts: number;
  migratedProducts: number;
  migratedImages: number;
  bytesFreed: number;
  failedProducts: number;
  details: ProductMigrationDetail[];
}

export interface StorageBucketAdapter {
  name: string;
  uploadPublicProductImage: (params: {
    storagePath: string;
    buffer: Buffer;
    contentType: string;
    downloadToken: string;
  }) => Promise<string>;
  deleteObjectBestEffort: (storagePath: string) => Promise<void>;
}

const DEFAULT_FALLBACK_BUCKET = "original-micron-7sjh2.firebasestorage.app";

export function resolveProductStorageBucketName(): string {
  const fromEnv =
    process.env.FIREBASE_STORAGE_BUCKET?.trim() ||
    process.env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  if (fromEnv) return fromEnv;
  if (typeof firebaseConfig.storageBucket === "string" && firebaseConfig.storageBucket.trim()) {
    return firebaseConfig.storageBucket.trim();
  }
  return DEFAULT_FALLBACK_BUCKET;
}

export function buildFirebaseStorageDownloadUrl(
  bucketName: string,
  storagePath: string,
  downloadToken: string
): string {
  const encodedPath = encodeURIComponent(storagePath);
  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucketName)}/o/${encodedPath}?alt=media&token=${encodeURIComponent(downloadToken)}`;
}

function createDefaultBucketAdapter(bucketName: string): StorageBucketAdapter {
  const bucket = admin.storage().bucket(bucketName);
  return {
    name: bucketName,
    async uploadPublicProductImage({ storagePath, buffer, contentType, downloadToken }) {
      const file = bucket.file(storagePath);
      await file.save(buffer, {
        resumable: false,
        metadata: {
          contentType,
          cacheControl: "public, max-age=31536000, immutable",
          metadata: { firebaseStorageDownloadTokens: downloadToken },
        },
      });
      return buildFirebaseStorageDownloadUrl(bucketName, storagePath, downloadToken);
    },
    async deleteObjectBestEffort(storagePath) {
      try {
        await bucket.file(storagePath).delete({ ignoreNotFound: true });
      } catch (err: unknown) {
        safeLogger.warn("[Base64Migration] ⚠️ Cleanup rollback delete skipped", {
          storagePath,
          err: err instanceof Error ? err.message : String(err),
        });
      }
    },
  };
}

export async function auditAndMigrateProductBase64Images(
  options: Base64MigrationOptions = {},
  deps?: {
    firestore?: admin.firestore.Firestore;
    storage?: StorageBucketAdapter;
  }
): Promise<Base64MigrationReport> {
  const dryRun = options.dryRun !== false;
  const maxProducts = Math.min(Math.max(1, options.limit ?? 200), 1000);
  const firestore = deps?.firestore ?? db;
  const bucketName = deps?.storage?.name ?? resolveProductStorageBucketName();
  const storageAdapter = deps?.storage ?? createDefaultBucketAdapter(bucketName);

  const report: Base64MigrationReport = {
    dryRun,
    bucketName,
    scannedProducts: 0,
    affectedProducts: 0,
    migratedProducts: 0,
    migratedImages: 0,
    bytesFreed: 0,
    failedProducts: 0,
    details: [],
  };

  const docs: Array<{ id: string; ref: admin.firestore.DocumentReference; data: Record<string, unknown> }> = [];

  if (options.productId) {
    const snap = await firestore.collection("products").doc(options.productId).get();
    if (snap.exists) {
      docs.push({ id: snap.id, ref: snap.ref, data: (snap.data() || {}) as Record<string, unknown> });
    }
  } else {
    const pageSize = Math.min(200, maxProducts);
    let lastDoc: admin.firestore.QueryDocumentSnapshot | null = null;
    while (docs.length < maxProducts) {
      const remaining = maxProducts - docs.length;
      let query: admin.firestore.Query = firestore.collection("products").limit(Math.min(pageSize, remaining));
      if (lastDoc && typeof query.startAfter === "function") {
        query = query.startAfter(lastDoc);
      }
      const snap = await query.get();
      if (snap.empty) break;
      for (const doc of snap.docs) {
        docs.push({ id: doc.id, ref: doc.ref, data: (doc.data() || {}) as Record<string, unknown> });
      }
      if (snap.docs.length < Math.min(pageSize, remaining)) break;
      lastDoc = snap.docs[snap.docs.length - 1];
      if (!lastDoc || typeof firestore.collection("products").startAfter !== "function") break;
    }
  }

  report.scannedProducts = docs.length;

  for (const doc of docs) {
    const slots = collectProductBase64Slots(doc.data);
    if (slots.length === 0) continue;

    report.affectedProducts++;
    const sellerId = sanitizePathSegment(doc.data.sellerId, "legacy_seller");
    const safeProductId = sanitizePathSegment(doc.id, "product");
    const uniqueDataUris = Array.from(new Set(slots));
    const totalInlineBytes = slots.reduce((sum, raw) => sum + raw.length, 0);

    if (dryRun) {
      report.bytesFreed += totalInlineBytes;
      report.details.push({
        productId: doc.id,
        sellerId,
        status: "dry_run",
        base64SlotsFound: slots.length,
        uniqueUploads: uniqueDataUris.length,
        bytesFreed: totalInlineBytes,
      });
      continue;
    }

    const uploadedPaths: string[] = [];
    const urlMap = new Map<string, string>();
    try {
      for (let i = 0; i < uniqueDataUris.length; i++) {
        const parsed = parseBase64ImageDataUri(uniqueDataUris[i]);
        if (!parsed.ok) {
          throw new Error(`Slot #${i + 1}: ${parsed.error}`);
        }
        const { mimeType, extension, buffer, sha256Short } = parsed.data;
        const storagePath = `products/${sellerId}/images/migrated_${safeProductId}_${i}_${sha256Short}.${extension}`;
        const downloadToken = crypto.randomUUID();
        const publicUrl = await storageAdapter.uploadPublicProductImage({
          storagePath,
          buffer,
          contentType: mimeType,
          downloadToken,
        });
        uploadedPaths.push(storagePath);
        urlMap.set(uniqueDataUris[i], publicUrl);
      }

      const patch = applyStorageUrlsToProduct(doc.data, urlMap);
      await doc.ref.update({
        ...patch,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        base64MigratedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      report.migratedProducts++;
      report.migratedImages += uniqueDataUris.length;
      report.bytesFreed += totalInlineBytes;
      report.details.push({
        productId: doc.id,
        sellerId,
        status: "migrated",
        base64SlotsFound: slots.length,
        uniqueUploads: uniqueDataUris.length,
        bytesFreed: totalInlineBytes,
      });
    } catch (err: unknown) {
      await Promise.all(uploadedPaths.map((p) => storageAdapter.deleteObjectBestEffort(p)));
      const message = err instanceof Error ? err.message : String(err);
      report.failedProducts++;
      report.details.push({
        productId: doc.id,
        sellerId,
        status: "failed",
        base64SlotsFound: slots.length,
        uniqueUploads: 0,
        bytesFreed: 0,
        error: message,
      });
      safeLogger.error("[Base64Migration] ❌ Échec migration produit", {
        productId: doc.id,
        err: message,
      });
    }
  }

  if (!dryRun && report.migratedProducts > 0) {
    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();
    CoreService.invalidateHomeDataCache();

    await firestore
      .collection("audit_logs")
      .add({
        type: "SYSTEM_MIGRATION",
        action: "MIGRATE_PRODUCT_BASE64_IMAGES",
        adminId: options.adminId || "cli_script",
        details: `${report.migratedProducts} produit(s), ${report.migratedImages} image(s), ${report.bytesFreed} octets libérés`,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      })
      .catch(() => null);
  }

  return report;
}
