import { db } from "../../../config/firebase-admin";
import type { StoreLayoutVersion } from "../customPage.types";
import { safeLogger } from "../../../utils/logger";

const PUCK_SLOT_KEYS = new Set(["children", "columnOne", "columnTwo", "columnThree"]);
const MAX_EXTRACT_DEPTH = 16;

export function hasPuckDataContent(puckData: unknown): boolean {
  if (!puckData || typeof puckData !== "object" || Array.isArray(puckData)) return false;
  const content = (puckData as Record<string, unknown>).content;
  return Array.isArray(content) && content.length > 0;
}

export function hasPublishableLayoutContent(version?: StoreLayoutVersion | null): boolean {
  if (!version) return false;
  if (Array.isArray(version.sections) && version.sections.length > 0) return true;
  return hasPuckDataContent(version.puckData);
}

/**
 * Collects product IDs referenced inside a Puck document (content, zones, nested slots)
 * without failing on older historical snapshots so publish/rollback IDOR checks remain exhaustive.
 */
export function extractPuckReferencedProductIds(puckData: unknown): string[] {
  const ids = new Set<string>();
  const addId = (raw: unknown) => {
    if (typeof raw === "string" && raw.trim().length > 0) ids.add(raw.trim());
  };

  const walkValue = (val: unknown, depth: number) => {
    if (depth > MAX_EXTRACT_DEPTH || !val || typeof val !== "object") return;
    if (Array.isArray(val)) {
      val.forEach((item) => walkValue(item, depth + 1));
      return;
    }
    const obj = val as Record<string, unknown>;
    addId(obj.productId);
    addId(obj.featuredProductId);
    addId(obj.targetProductId);
    if (Array.isArray(obj.productIds)) {
      obj.productIds.forEach(addId);
    }
    if (Array.isArray(obj.hotspots)) {
      obj.hotspots.forEach((h) => {
        if (h && typeof h === "object") addId((h as Record<string, unknown>).productId);
      });
    }
    if (obj.zones && typeof obj.zones === "object" && !Array.isArray(obj.zones)) {
      Object.values(obj.zones as Record<string, unknown>).forEach((zVal) => walkValue(zVal, depth + 1));
    }
    for (const [k, v] of Object.entries(obj)) {
      if (PUCK_SLOT_KEYS.has(k) || k === "props" || k === "content" || k === "hotspots") {
        walkValue(v, depth + 1);
      } else if (Array.isArray(v) || (v && typeof v === "object")) {
        if (k === "items" || k === "slides" || k === "cards" || k === "cinematicConfig" || k === "button") {
          walkValue(v, depth + 1);
        }
      }
    }
  };

  walkValue(puckData, 0);
  return Array.from(ids);
}

/**
 * Best-effort retention pruning after publish commit so history subcollections stay bounded
 * without adding latency or write contention to the main ACID publish transaction.
 */
export async function pruneLayoutHistory(
  layoutRef: FirebaseFirestore.DocumentReference,
  keepCount: number
): Promise<number> {
  try {
    const historyCol = layoutRef.collection("history");
    if (typeof historyCol.orderBy !== "function") return 0;
    const snap = await historyCol.orderBy("versionNumber", "desc").limit(keepCount + 25).get();
    if (!snap || !Array.isArray(snap.docs) || snap.docs.length <= keepCount) return 0;
    const toDelete = snap.docs.slice(keepCount);
    const batch = db.batch();
    toDelete.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    return toDelete.length;
  } catch (err: unknown) {
    safeLogger.warn("[StoreStudio] History pruning skipped", {
      path: layoutRef.path,
      error: err instanceof Error ? err.message : String(err),
    });
    return 0;
  }
}
