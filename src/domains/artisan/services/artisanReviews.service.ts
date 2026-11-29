import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { ArtisanReview } from "../../../types/artisan";
import { ArtisanPublicService } from "./artisanPublic.service";
import { syncProfileChangesToOffers } from "./artisanProfileSync";

const ARTISANS_COLLECTION = "artisan_profiles";
const REVIEWS_COLLECTION = "artisan_reviews";

export class ArtisanReviewsService {
  static async getArtisanReviews(artisanId: string): Promise<ArtisanReview[]> {
    if (!db) return [];

    try {
      const snapshot = await db
        .collection(REVIEWS_COLLECTION)
        .where("artisanId", "==", artisanId)
        .orderBy("createdAt", "desc")
        .limit(50)
        .get();

      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<ArtisanReview, "id">),
      }));
    } catch (orderedErr) {
      safeLogger.warn("[ArtisanReviewsService] Ordered query failed, using fallback", {
        artisanId,
        error: orderedErr instanceof Error ? orderedErr.message : String(orderedErr),
      });
      try {
        const fallbackSnap = await db
          .collection(REVIEWS_COLLECTION)
          .where("artisanId", "==", artisanId)
          .limit(50)
          .get();
        return fallbackSnap.docs
          .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<ArtisanReview, "id">) }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      } catch (err) {
        safeLogger.error("[ArtisanReviewsService] getArtisanReviews fallback error", {
          error: err instanceof Error ? err.message : String(err),
        });
        return [];
      }
    }
  }

  static async addReview(
    reviewOrClientId:
      | string
      | {
          artisanId: string;
          userId: string;
          userName: string;
          rating: number;
          comment: string;
          serviceTitle?: string;
          wilaya?: string;
        },
    clientNameParam?: string,
    artisanIdParam?: string,
    ratingParam?: number,
    commentParam?: string,
    serviceTitleParam?: string,
    wilayaParam?: string
  ): Promise<{ success: boolean; review?: ArtisanReview; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };

    try {
      const input =
        typeof reviewOrClientId === "object" && reviewOrClientId !== null
          ? {
              clientId: reviewOrClientId.userId,
              clientName: reviewOrClientId.userName || "Client Olmart",
              artisanId: reviewOrClientId.artisanId,
              rating: reviewOrClientId.rating,
              comment: reviewOrClientId.comment || "",
              serviceTitle: reviewOrClientId.serviceTitle || "",
              wilaya: reviewOrClientId.wilaya || "",
            }
          : {
              clientId: reviewOrClientId,
              clientName: clientNameParam || "Client Olmart",
              artisanId: artisanIdParam || "",
              rating: ratingParam || 5,
              comment: commentParam || "",
              serviceTitle: serviceTitleParam || "",
              wilaya: wilayaParam || "",
            };

      if (!input.clientId) return { success: false, error: "Connexion requise pour publier un avis." };
      if (!input.artisanId) return { success: false, error: "Artisan introuvable" };

      const artisan = await ArtisanPublicService.getArtisanById(input.artisanId, false);
      if (!artisan) return { success: false, error: "Artisan introuvable" };

      if (artisan.userId && artisan.userId === input.clientId) {
        return { success: false, error: "Vous ne pouvez pas évaluer votre propre profil artisan." };
      }

      const clampedRating = Math.max(1, Math.min(5, Math.round(Number(input.rating))));
      const now = new Date().toISOString();
      const reviewDocId = `${input.artisanId}_${input.clientId}`.replace(/[^a-zA-Z0-9_-]/g, "_");
      const newReview: Omit<ArtisanReview, "id"> = {
        artisanId: input.artisanId,
        clientId: input.clientId,
        clientName: input.clientName.trim() || "Client Olmart",
        rating: clampedRating,
        comment: input.comment.trim().slice(0, 1000),
        serviceTitle: input.serviceTitle.trim(),
        wilaya: input.wilaya.trim(),
        createdAt: now,
      };

      const artisanRef = db.collection(ARTISANS_COLLECTION).doc(input.artisanId);
      const reviewRef = db.collection(REVIEWS_COLLECTION).doc(reviewDocId);

      const txOutcome = await db.runTransaction(async (tx) => {
        const artisanSnap = await tx.get(artisanRef);
        if (!artisanSnap.exists) {
          return { ok: false as const, error: "Artisan introuvable" };
        }
        const existingReviewSnap = await tx.get(reviewRef);
        if (existingReviewSnap.exists) {
          return { ok: false as const, error: "Vous avez déjà publié un avis pour cet artisan." };
        }

        const artisanData = artisanSnap.data() as {
          userId?: string;
          rating?: number;
          reviewCount?: number;
          ratingSum?: number;
        };
        if (artisanData.userId && artisanData.userId === input.clientId) {
          return { ok: false as const, error: "Vous ne pouvez pas évaluer votre propre profil artisan." };
        }

        const prevCount = Math.max(0, Number(artisanData.reviewCount || 0));
        const prevSum =
          typeof artisanData.ratingSum === "number"
            ? artisanData.ratingSum
            : Number(artisanData.rating || 0) * prevCount;
        const nextCount = prevCount + 1;
        const nextSum = prevSum + clampedRating;
        const nextAvg = Number((nextSum / nextCount).toFixed(1));

        tx.set(reviewRef, newReview);
        tx.update(artisanRef, {
          rating: nextAvg,
          reviewCount: nextCount,
          ratingSum: nextSum,
          updatedAt: now,
        });

        return { ok: true as const, newAverage: nextAvg, totalReviews: nextCount };
      });

      if (!txOutcome.ok) {
        return { success: false, error: txOutcome.error };
      }

      await syncProfileChangesToOffers(input.artisanId, {
        artisanRating: txOutcome.newAverage,
        artisanReviewCount: txOutcome.totalReviews,
      });

      return { success: true, review: { id: reviewDocId, ...newReview } };
    } catch (error) {
      safeLogger.error("[ArtisanReviewsService] addReview error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible d'ajouter l'avis" };
    }
  }
}
