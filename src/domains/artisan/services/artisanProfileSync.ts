import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { invalidateArtisanOffersCache } from "./artisanOffers.service";

const OFFERS_COLLECTION = "artisan_offers";
const USERS_COLLECTION = "users";

export function normalizeAlgerianPhone(raw: string): string {
  return String(raw || "").replace(/[\s.-]+/g, "").trim();
}

export function isValidAlgerianPhone(raw: string): boolean {
  const cleaned = normalizeAlgerianPhone(raw);
  return /^(0[567][0-9]{8}|\+213[567][0-9]{8}|0[234][0-9]{7})$/.test(cleaned);
}

export async function syncArtisanUserLink(
  userId: string,
  artisanProfileId: string,
  tradeName: string
): Promise<void> {
  if (!db || !userId) return;
  try {
    await db
      .collection(USERS_COLLECTION)
      .doc(userId)
      .set(
        {
          hasArtisanProfile: true,
          artisanProfileId,
          artisanTradeName: tradeName,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
  } catch (err) {
    safeLogger.warn("[ArtisanProfileSync] Failed to link artisan profile on users doc", {
      userId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export interface OfferMetadataSyncPatch {
  artisanName?: string;
  artisanAvatarUrl?: string;
  artisanYearsExp?: number;
  artisanRating?: number;
  artisanReviewCount?: number;
  isAvailable?: boolean;
}

export async function syncProfileChangesToOffers(
  artisanId: string,
  patch: OfferMetadataSyncPatch
): Promise<void> {
  if (!db || !artisanId) return;
  const cleanPatch: Record<string, string | number | boolean> = {};
  if (patch.artisanName !== undefined) cleanPatch.artisanName = patch.artisanName;
  if (patch.artisanAvatarUrl !== undefined) cleanPatch.artisanAvatarUrl = patch.artisanAvatarUrl;
  if (patch.artisanYearsExp !== undefined) cleanPatch.artisanYearsExp = patch.artisanYearsExp;
  if (patch.artisanRating !== undefined) cleanPatch.artisanRating = patch.artisanRating;
  if (patch.artisanReviewCount !== undefined) cleanPatch.artisanReviewCount = patch.artisanReviewCount;
  if (patch.isAvailable !== undefined) cleanPatch.isAvailable = patch.isAvailable;

  if (Object.keys(cleanPatch).length === 0) return;

  try {
    const snap = await db
      .collection(OFFERS_COLLECTION)
      .where("artisanId", "==", artisanId)
      .limit(100)
      .get();

    if (snap.empty) return;
    const now = new Date().toISOString();
    const batch = db.batch();
    snap.docs.forEach((doc) => {
      batch.update(doc.ref, { ...cleanPatch, updatedAt: now });
    });
    await batch.commit();
    invalidateArtisanOffersCache();
  } catch (err) {
    safeLogger.warn("[ArtisanProfileSync] Failed to sync profile metadata to offers", {
      artisanId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
