import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import type { OlmartPageHistoryKind, OlmartSymbolId } from "../studioPageV4.types";

export const STORE_PAGES_COLLECTION = "store_pages";
export const STORE_SYMBOLS_COLLECTION = "store_symbols";
export const STORE_MEDIA_COLLECTION = "store_media";

export function isStudioV4CanonicalPagesEnabled(): boolean {
  return process.env.STUDIO_V4_CANONICAL_PAGES === "true";
}

export function getStorePagesRootRef(sellerId: string): FirebaseFirestore.DocumentReference {
  return db.collection(STORE_PAGES_COLLECTION).doc(sellerId);
}

export function getPageMetaCol(sellerId: string): FirebaseFirestore.CollectionReference {
  return getStorePagesRootRef(sellerId).collection("pages");
}

export function getPageMetaRef(sellerId: string, pageId: string): FirebaseFirestore.DocumentReference {
  return getPageMetaCol(sellerId).doc(pageId);
}

export function getPageDraftRef(sellerId: string, pageId: string): FirebaseFirestore.DocumentReference {
  return getStorePagesRootRef(sellerId).collection("drafts").doc(pageId);
}

export function getPagePublishedRef(sellerId: string, pageId: string): FirebaseFirestore.DocumentReference {
  return getStorePagesRootRef(sellerId).collection("published").doc(pageId);
}

export function getPageHistoryCol(sellerId: string, _pageId?: string): FirebaseFirestore.CollectionReference {
  return getStorePagesRootRef(sellerId).collection("history");
}

export function getPageHistoryRef(sellerId: string, historyId: string): FirebaseFirestore.DocumentReference {
  return getStorePagesRootRef(sellerId).collection("history").doc(historyId);
}

export function getStoreSymbolsCol(sellerId: string): FirebaseFirestore.CollectionReference {
  return db.collection(STORE_SYMBOLS_COLLECTION).doc(sellerId).collection("symbols");
}

export function getStoreSymbolRef(sellerId: string, symbolId: OlmartSymbolId): FirebaseFirestore.DocumentReference {
  return getStoreSymbolsCol(sellerId).doc(symbolId);
}

export function getStoreMediaCol(sellerId: string): FirebaseFirestore.CollectionReference {
  return db.collection(STORE_MEDIA_COLLECTION).doc(sellerId).collection("assets");
}

export function getStoreMediaRef(sellerId: string, assetId: string): FirebaseFirestore.DocumentReference {
  return getStoreMediaCol(sellerId).doc(assetId);
}

/**
 * Best-effort LRU pruning scoped by (pageId, kind) so each page keeps bounded
 * publish snapshots and manual checkpoints without inflating hot docs.
 */
export async function prunePageHistoryByKind(
  sellerId: string,
  pageId: string,
  kind: OlmartPageHistoryKind,
  keepCount: number
): Promise<number> {
  try {
    const col = getPageHistoryCol(sellerId, pageId);
    const snap = await col
      .where("pageId", "==", pageId)
      .where("kind", "==", kind)
      .orderBy("createdAt", "desc")
      .limit(keepCount + 25)
      .get();
    if (!snap || !Array.isArray(snap.docs) || snap.docs.length <= keepCount) return 0;
    const stale = snap.docs.slice(keepCount);
    const batch = db.batch();
    stale.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    return stale.length;
  } catch (err: unknown) {
    safeLogger.warn("[StoreStudioV4] History pruning skipped", {
      sellerId,
      pageId,
      kind,
      error: err instanceof Error ? err.message : String(err),
    });
    return 0;
  }
}
