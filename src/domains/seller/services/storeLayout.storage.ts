import type { DocumentReference, DocumentSnapshot, Transaction } from "firebase-admin/firestore";
import { db, admin } from "../../../config/firebase-admin";
import type { StoreConfig, StoreLayoutDocument, StoreLayoutVersion } from "../customPage.types";

export const STORE_LAYOUTS_COLLECTION = "store_layouts";
export const STORE_LAYOUT_DRAFTS_COLLECTION = "store_layout_drafts";

export interface StoreLayoutDraftDoc {
  sellerId: string;
  draft: StoreLayoutVersion;
  currentVersion?: number;
  updatedAt?: unknown;
}

export interface ResolvedDraftState {
  readonly draft: StoreLayoutVersion | undefined;
  readonly currentVersion: number;
  readonly source: "dedicated" | "legacy" | "none";
  readonly legacyPublished: unknown;
  readonly hasLegacyDraftField: boolean;
}

export function getStoreLayoutRef(sellerId: string): DocumentReference {
  return db.collection(STORE_LAYOUTS_COLLECTION).doc(sellerId);
}

export function getStoreDraftRef(sellerId: string): DocumentReference {
  return db.collection(STORE_LAYOUT_DRAFTS_COLLECTION).doc(sellerId);
}

export function resolveDraftState(
  draftSnap: DocumentSnapshot | undefined | null,
  legacySnap: DocumentSnapshot | undefined | null
): ResolvedDraftState {
  const dedicatedData = draftSnap?.exists ? (draftSnap.data() as StoreLayoutDraftDoc | undefined) : undefined;
  const legacyData = legacySnap?.exists ? (legacySnap.data() as StoreLayoutDocument | undefined) : undefined;
  const hasDedicatedDraft = Boolean(dedicatedData?.draft);
  const hasLegacyDraftField = Boolean(legacyData?.draft);
  return {
    draft: hasDedicatedDraft ? dedicatedData!.draft : legacyData?.draft,
    currentVersion: legacyData?.currentVersion || dedicatedData?.currentVersion || dedicatedData?.draft?.versionNumber || 1,
    source: hasDedicatedDraft ? "dedicated" : hasLegacyDraftField ? "legacy" : "none",
    legacyPublished: legacyData?.published,
    hasLegacyDraftField,
  };
}

/**
 * Reads draft state for a non-transactional pre-check without downloading the 457 KB
 * legacy `store_layouts` doc once a dedicated `store_layout_drafts/{sellerId}` exists.
 */
export async function readActiveDraftForPreCheck(sellerId: string): Promise<ResolvedDraftState> {
  const draftSnap = await getStoreDraftRef(sellerId).get();
  if (draftSnap?.exists && (draftSnap.data() as StoreLayoutDraftDoc | undefined)?.draft) {
    return resolveDraftState(draftSnap, null);
  }
  const legacySnap = await getStoreLayoutRef(sellerId).get();
  return resolveDraftState(draftSnap, legacySnap);
}

/** Reads draft state inside an ACID transaction, touching legacy `store_layouts` only when needed. */
export async function readActiveDraftInTx(
  t: Transaction,
  sellerId: string
): Promise<ResolvedDraftState> {
  const draftSnap = await t.get(getStoreDraftRef(sellerId));
  if (draftSnap?.exists && (draftSnap.data() as StoreLayoutDraftDoc | undefined)?.draft) {
    return resolveDraftState(draftSnap, null);
  }
  const legacySnap = await t.get(getStoreLayoutRef(sellerId));
  return resolveDraftState(draftSnap, legacySnap);
}

/** Returns a FieldValue.delete() sentinel for removing legacy embedded draft after publish. */
export function buildLegacyDraftDeletePayload(): Record<string, unknown> {
  const deleteFn = admin?.firestore?.FieldValue?.delete;
  return typeof deleteFn === "function" ? { draft: deleteFn() } : {};
}

/** Returns true only when fields mirrored to `users` / `publicProfiles` actually changed. */
export function hasPublicProfileMirrorChanges(
  existingConfig: StoreConfig | null,
  nextConfig: StoreConfig
): boolean {
  if (!existingConfig) return true;
  return (
    existingConfig.shopName !== nextConfig.shopName ||
    existingConfig.shopSlug !== nextConfig.shopSlug ||
    (existingConfig.shopDescription || "") !== (nextConfig.shopDescription || "") ||
    (existingConfig.wilaya || "") !== (nextConfig.wilaya || "") ||
    (existingConfig.commune || "") !== (nextConfig.commune || "") ||
    (existingConfig.logoUrl || "") !== (nextConfig.logoUrl || "") ||
    (existingConfig.bannerUrl || "") !== (nextConfig.bannerUrl || "")
  );
}

/** Builds the mirrored public profile payload for `users/{sellerId}` and `publicProfiles/{sellerId}`. */
export function buildPublicProfileSyncFields(
  nextConfig: StoreConfig,
  payload: Partial<StoreConfig>
): Record<string, unknown> {
  return {
    shopName: nextConfig.shopName,
    storeName: nextConfig.shopName,
    displayName: nextConfig.shopName,
    shopSlug: nextConfig.shopSlug,
    slug: nextConfig.shopSlug,
    shopDescription: nextConfig.shopDescription || "",
    description: nextConfig.shopDescription || "",
    wilaya: nextConfig.wilaya || "",
    commune: nextConfig.commune || "",
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    ...(payload.logoUrl !== undefined || nextConfig.logoUrl
      ? { logoUrl: nextConfig.logoUrl || "", photoURL: nextConfig.logoUrl || "", avatarUrl: nextConfig.logoUrl || "" }
      : {}),
    ...(payload.bannerUrl !== undefined || nextConfig.bannerUrl
      ? { bannerUrl: nextConfig.bannerUrl || "", coverUrl: nextConfig.bannerUrl || "" }
      : {}),
  };
}

/** Atomically initializes store_layout_drafts and store_layouts without overwriting concurrent writes. */
export async function initLegacyLayoutAtomically(
  sellerId: string,
  initialDraft: StoreLayoutVersion
): Promise<StoreLayoutDocument> {
  const layoutRef = getStoreLayoutRef(sellerId);
  const draftRef = getStoreDraftRef(sellerId);
  return db.runTransaction(async (t) => {
    const [existingLayout, existingDraft] = await Promise.all([t.get(layoutRef), t.get(draftRef)]);
    if (existingLayout.exists) {
      const legacy = existingLayout.data() as StoreLayoutDocument;
      const resolved = resolveDraftState(existingDraft, existingLayout);
      return { ...legacy, draft: resolved.draft ?? legacy.draft };
    }
    const nowIso = new Date().toISOString();
    if (!existingDraft.exists) {
      t.set(draftRef, { sellerId, draft: initialDraft, currentVersion: 1, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    }
    t.set(layoutRef, { sellerId, published: null, currentVersion: 1, updatedAt: nowIso });
    return { sellerId, draft: existingDraft.exists ? resolveDraftState(existingDraft, null).draft ?? initialDraft : initialDraft, published: null, currentVersion: 1, updatedAt: nowIso };
  });
}
