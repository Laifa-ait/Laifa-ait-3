import { admin, db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { ArtisanProfile, ArtisanTrade } from "../../../types/artisan";
import { DEFAULT_ARTISAN_TRADES } from "../../../data/artisanTrades";
import {
  normalizeSearchText,
  scoreArtisanMatch,
  tokenizeSearchQuery,
} from "../artisanSearchEngine";

const ARTISANS_COLLECTION = "artisan_profiles";
const ARTISAN_TRADES_COLLECTION = "artisan_trades";
const APPROVED_CACHE_TTL_MS = 60 * 1000;

interface ApprovedArtisansCacheEntry {
  expiresAt: number;
  artisans: ArtisanProfile[];
}

let approvedArtisansCache: ApprovedArtisansCacheEntry | null = null;

export function invalidateApprovedArtisansCache(): void {
  approvedArtisansCache = null;
}

function sanitizePublicProfile(profile: ArtisanProfile): ArtisanProfile {
  // Strip sensitive PII, internal verification info and KYC documents
  const {
    nationalIdCard: _a,
    identityDocuments: _b,
    documents: _c,
    rejectionReason: _d,
    email: _e,
    phone: _f,
    whatsapp: _w,
    address: _g,
    ...publicProfile
  } = profile as ArtisanProfile & {
    nationalIdCard?: unknown;
    identityDocuments?: unknown;
    documents?: unknown;
    rejectionReason?: unknown;
    email?: unknown;
    phone?: unknown;
    whatsapp?: unknown;
    address?: unknown;
  };
  void _a; void _b; void _c; void _d; void _e; void _f; void _w; void _g;
  return publicProfile as ArtisanProfile;
}

export class ArtisanPublicService {
  private static async loadApprovedArtisansCached(): Promise<ArtisanProfile[]> {
    if (!db) return [];
    const now = Date.now();
    if (approvedArtisansCache && approvedArtisansCache.expiresAt > now) {
      return approvedArtisansCache.artisans;
    }

    const snapshot = await db
      .collection(ARTISANS_COLLECTION)
      .where("status", "==", "approved")
      .limit(200)
      .get();

    const artisans: ArtisanProfile[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<ArtisanProfile, "id">),
    }));

    approvedArtisansCache = {
      expiresAt: now + APPROVED_CACHE_TTL_MS,
      artisans,
    };
    return artisans;
  }

  static async listApprovedArtisans(filters: {
    tradeId?: string;
    wilaya?: string;
    commune?: string;
    search?: string;
    isAvailable?: boolean;
    limit?: number;
  }): Promise<ArtisanProfile[]> {
    if (!db) return [];

    try {
      const allApproved = await this.loadApprovedArtisansCached();
      let results = [...allApproved];

      if (filters.tradeId) {
        const targetTrade = normalizeSearchText(filters.tradeId);
        results = results.filter(
          (a) =>
            normalizeSearchText(a.tradeId) === targetTrade ||
            normalizeSearchText(a.tradeId).includes(targetTrade) ||
            normalizeSearchText(a.tradeName).includes(targetTrade)
        );
      }

      if (filters.wilaya) {
        const targetWilaya = normalizeSearchText(filters.wilaya);
        results = results.filter((a) => normalizeSearchText(a.wilaya).includes(targetWilaya));
      }

      if (filters.commune) {
        const targetCommune = normalizeSearchText(filters.commune);
        results = results.filter(
          (a) =>
            normalizeSearchText(a.commune).includes(targetCommune) ||
            (Array.isArray(a.serviceArea) &&
              a.serviceArea.some((area) => normalizeSearchText(area).includes(targetCommune)))
        );
      }

      if (filters.isAvailable !== undefined) {
        results = results.filter((a) => Boolean(a.isAvailable) === filters.isAvailable);
      }

      const queryTokens = tokenizeSearchQuery(filters.search);
      const scoreMap = new Map<string, number>();
      if (queryTokens.length > 0) {
        results = results.filter((artisan) => {
          const score = scoreArtisanMatch(artisan, queryTokens);
          if (score > 0) {
            scoreMap.set(artisan.id, score);
            return true;
          }
          return false;
        });
      }

      results.sort((a, b) => {
        if (queryTokens.length > 0) {
          const scoreDiff = (scoreMap.get(b.id) || 0) - (scoreMap.get(a.id) || 0);
          if (scoreDiff !== 0) return scoreDiff;
        }
        return (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0);
      });

      const limit = Math.min(Math.max(1, filters.limit || 50), 100);
      return results.slice(0, limit).map(sanitizePublicProfile);
    } catch (error) {
      safeLogger.error("[ArtisanPublicService] listApprovedArtisans error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return [];
    }
  }

  static async getArtisanById(id: string, incrementView = true): Promise<ArtisanProfile | null> {
    if (!db) return null;

    try {
      const docRef = db.collection(ARTISANS_COLLECTION).doc(id);
      const doc = await docRef.get();

      if (!doc.exists) return null;

      const profile = { id: doc.id, ...(doc.data() as Omit<ArtisanProfile, "id">) };

      if (profile.status !== "approved") {
        return null;
      }

      if (incrementView) {
        docRef
          .update({ viewsCount: admin.firestore.FieldValue.increment(1) })
          .catch((err) => {
            safeLogger.warn("[ArtisanPublicService] Failed to increment viewsCount asynchronously", {
              artisanId: id,
              error: err instanceof Error ? err.message : String(err),
            });
          });
      }

      return sanitizePublicProfile(profile);
    } catch (error) {
      safeLogger.error("[ArtisanPublicService] getArtisanById error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  private static tradesCache: { data: ArtisanTrade[]; expiresAt: number } | null = null;

  static async getTrades(): Promise<ArtisanTrade[]> {
    if (!db) return DEFAULT_ARTISAN_TRADES;
    const now = Date.now();
    if (this.tradesCache && this.tradesCache.expiresAt > now) {
      return this.tradesCache.data;
    }

    try {
      const snapshot = await db.collection(ARTISAN_TRADES_COLLECTION).limit(100).get();
      if (snapshot.empty) {
        this.tradesCache = { data: DEFAULT_ARTISAN_TRADES, expiresAt: now + 10 * 60 * 1000 };
        return DEFAULT_ARTISAN_TRADES;
      }

      const trades = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<ArtisanTrade, "id">),
        }))
        .filter((t) => t.active !== false);

      this.tradesCache = { data: trades, expiresAt: now + 10 * 60 * 1000 };
      return trades;
    } catch (error) {
      safeLogger.warn("[ArtisanPublicService] getTrades error, falling back to defaults", {
        error: error instanceof Error ? error.message : String(error),
      });
      return DEFAULT_ARTISAN_TRADES;
    }
  }
}
