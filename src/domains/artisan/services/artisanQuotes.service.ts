import { admin, db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import { ArtisanQuoteRequest } from "../../../types/artisan";
import { ArtisanPublicService } from "./artisanPublic.service";
import { ArtisanProfileService } from "./artisanProfile.service";

const ARTISANS_COLLECTION = "artisan_profiles";
const OFFERS_COLLECTION = "artisan_offers";
const QUOTE_REQUESTS_COLLECTION = "artisan_quote_requests";
const CONVERSATIONS_COLLECTION = "conversations";

type QuoteStatus = ArtisanQuoteRequest["status"];

const VALID_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  pending: ["responded", "declined", "cancelled"],
  responded: ["responded", "accepted", "declined", "cancelled"],
  accepted: ["completed", "cancelled"],
  completed: [],
  declined: [],
  cancelled: [],
};

function buildQuoteSystemTimelineMessage(
  status: QuoteStatus,
  actorRole: "artisan" | "client",
  extra?: { proposedPriceDzd?: number; proposedDelay?: string; artisanResponse?: string; declineReason?: string }
): string {
  if (status === "responded") {
    const parts = ["Devis chiffré envoyé par l'artisan"];
    if (extra?.proposedPriceDzd) parts.push(`Montant : ${extra.proposedPriceDzd.toLocaleString("fr-DZ")} DA`);
    if (extra?.proposedDelay) parts.push(`Délai : ${extra.proposedDelay}`);
    if (extra?.artisanResponse) parts.push(extra.artisanResponse);
    return parts.join(" — ");
  }
  if (status === "accepted") return "Le client a accepté le devis. Intervention confirmée.";
  if (status === "completed") {
    return actorRole === "client"
      ? "Le client a confirmé la fin des travaux."
      : "L'artisan a marqué la prestation comme terminée.";
  }
  if (status === "cancelled") {
    return extra?.declineReason
      ? `Demande annulée : ${extra.declineReason}`
      : "Demande annulée.";
  }
  return extra?.declineReason
    ? `Demande déclinée : ${extra.declineReason}`
    : actorRole === "client"
      ? "Le client a décliné le devis proposé."
      : "L'artisan a décliné la demande.";
}

export class ArtisanQuotesService {
  static async submitQuoteRequest(
    clientId: string,
    clientEmail: string,
    payload: {
      artisanId: string;
      offerId?: string;
      offerTitle?: string;
      offerImageUrl?: string;
      clientName: string;
      clientPhone?: string;
      tradeId: string;
      serviceTitle?: string;
      title: string;
      description: string;
      wilaya: string;
      commune: string;
      address?: string;
      urgency: "urgent" | "standard" | "flexible";
      preferredDate?: string;
      estimatedBudget?: number;
    }
  ): Promise<{ success: boolean; request?: ArtisanQuoteRequest; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    if (!clientId) return { success: false, error: "Connexion requise pour envoyer une demande de devis." };

    try {
      const artisan = await ArtisanPublicService.getArtisanById(payload.artisanId, false);
      if (!artisan) return { success: false, error: "Artisan introuvable" };

      if (artisan.userId && clientId === artisan.userId) {
        return { success: false, error: "Vous ne pouvez pas vous envoyer une demande de devis à vous-même." };
      }

      const now = new Date().toISOString();
      const quoteRef = db.collection(QUOTE_REQUESTS_COLLECTION).doc();
      const artisanRef = db.collection(ARTISANS_COLLECTION).doc(payload.artisanId);

      const newRequest: Omit<ArtisanQuoteRequest, "id"> = {
        artisanId: payload.artisanId,
        artisanUserId: artisan.userId,
        artisanName: artisan.professionalName || artisan.fullName || "Artisan Olmart",
        ...(payload.offerId ? { offerId: payload.offerId } : {}),
        ...(payload.offerTitle ? { offerTitle: payload.offerTitle.trim() } : {}),
        ...(payload.offerImageUrl ? { offerImageUrl: payload.offerImageUrl } : {}),
        clientId,
        clientName: payload.clientName.trim(),
        ...(payload.clientPhone?.trim() ? { clientPhone: payload.clientPhone.trim() } : {}),
        clientEmail: clientEmail || "",
        tradeId: payload.tradeId || artisan.tradeId,
        tradeName: artisan.tradeName,
        serviceTitle: payload.serviceTitle || payload.offerTitle || "",
        title: payload.title.trim(),
        description: payload.description.trim(),
        wilaya: payload.wilaya,
        commune: payload.commune,
        address: payload.address || "",
        urgency: payload.urgency || "standard",
        preferredDate: payload.preferredDate || "",
        status: "pending",
        ...(payload.estimatedBudget ? { estimatedBudget: Number(payload.estimatedBudget) } : {}),
        createdAt: now,
        updatedAt: now,
      };

      await db.runTransaction(async (tx) => {
        const artisanSnap = await tx.get(artisanRef);
        if (!artisanSnap.exists) throw new Error("ARTISAN_NOT_FOUND");
        if (payload.offerId) {
          const offerRef = db.collection(OFFERS_COLLECTION).doc(payload.offerId);
          const offerSnap = await tx.get(offerRef);
          if (offerSnap.exists) {
            tx.update(offerRef, {
              quoteRequestsCount: admin.firestore.FieldValue.increment(1),
              updatedAt: now,
            });
          }
        }
        tx.set(quoteRef, newRequest);
        tx.update(artisanRef, { quoteRequestsCount: admin.firestore.FieldValue.increment(1) });
      });

      return { success: true, request: { id: quoteRef.id, ...newRequest } };
    } catch (error) {
      safeLogger.error("[ArtisanQuotesService] submitQuoteRequest error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible d'envoyer la demande" };
    }
  }

  static async getArtisanQuoteRequests(userId: string): Promise<ArtisanQuoteRequest[]> {
    if (!db) return [];
    try {
      const profile = await ArtisanProfileService.getMyArtisanProfile(userId);
      if (!profile) return [];
      const snapshot = await db
        .collection(QUOTE_REQUESTS_COLLECTION)
        .where("artisanId", "==", profile.id)
        .limit(100)
        .get();
      return snapshot.docs
        .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<ArtisanQuoteRequest, "id">) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      safeLogger.error("[ArtisanQuotesService] getArtisanQuoteRequests error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return [];
    }
  }

  static async getClientQuoteRequests(clientId: string): Promise<ArtisanQuoteRequest[]> {
    if (!db) return [];
    try {
      const snapshot = await db
        .collection(QUOTE_REQUESTS_COLLECTION)
        .where("clientId", "==", clientId)
        .limit(60)
        .get();
      return snapshot.docs
        .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<ArtisanQuoteRequest, "id">) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      safeLogger.error("[ArtisanQuotesService] getClientQuoteRequests error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return [];
    }
  }

  static async updateQuoteRequestStatus(
    userId: string,
    requestId: string,
    nextStatus: QuoteStatus,
    extra?: {
      artisanResponse?: string;
      proposedPriceDzd?: number;
      proposedDelay?: string;
      declineReason?: string;
    }
  ): Promise<{ success: boolean; request?: ArtisanQuoteRequest; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    if (!Object.prototype.hasOwnProperty.call(VALID_TRANSITIONS, nextStatus)) {
      return { success: false, error: "Statut de commande invalide." };
    }

    try {
      const profile = await ArtisanProfileService.getMyArtisanProfile(userId);
      const docRef = db.collection(QUOTE_REQUESTS_COLLECTION).doc(requestId);
      let updatedQuote: ArtisanQuoteRequest | undefined;
      let actorRole: "artisan" | "client" = "client";

      const txResult = await db.runTransaction(async (tx) => {
        const snap = await tx.get(docRef);
        if (!snap.exists) return { error: "Demande introuvable" };

        const current = { id: snap.id, ...(snap.data() as Omit<ArtisanQuoteRequest, "id">) };
        const isArtisanOwner = Boolean(
          (profile && current.artisanId === profile.id) || current.artisanUserId === userId
        );
        const isClientOwner = current.clientId === userId;

        if (!isArtisanOwner && !isClientOwner) {
          return { error: "Accès refusé. Vous n'êtes pas participant de cette demande." };
        }
        actorRole = isArtisanOwner ? "artisan" : "client";

        if (!VALID_TRANSITIONS[current.status]?.includes(nextStatus)) {
          return { error: `Transition non autorisée de "${current.status}" vers "${nextStatus}".` };
        }
        if (isClientOwner && !isArtisanOwner && nextStatus === "responded") {
          return { error: "Seul l'artisan peut chiffrer et envoyer un devis." };
        }
        if (isArtisanOwner && !isClientOwner && nextStatus === "accepted") {
          return { error: "Seul le client peut accepter le devis proposé." };
        }

        const now = new Date().toISOString();
        const patch: Partial<ArtisanQuoteRequest> = { status: nextStatus, updatedAt: now };

        if (nextStatus === "responded") patch.respondedAt = now;
        if (nextStatus === "accepted") patch.acceptedAt = now;
        if (nextStatus === "completed") patch.completedAt = now;
        if (nextStatus === "cancelled") patch.cancelledAt = now;
        if (extra?.declineReason?.trim()) patch.declineReason = extra.declineReason.trim().slice(0, 400);

        if (isArtisanOwner && extra) {
          if (extra.artisanResponse !== undefined) patch.artisanResponse = extra.artisanResponse.trim();
          if (extra.proposedPriceDzd !== undefined && Number(extra.proposedPriceDzd) > 0) {
            patch.proposedPriceDzd = Number(extra.proposedPriceDzd);
          }
          if (extra.proposedDelay !== undefined) patch.proposedDelay = extra.proposedDelay.trim();
        }

        tx.update(docRef, patch);
        if (nextStatus === "completed" && current.artisanId) {
          tx.update(db.collection(ARTISANS_COLLECTION).doc(current.artisanId), {
            completedJobsCount: admin.firestore.FieldValue.increment(1),
            updatedAt: now,
          });
        }
        updatedQuote = { ...current, ...patch };
        return { error: null };
      });

      if (txResult.error) return { success: false, error: txResult.error };

      if (updatedQuote?.conversationId) {
        const sysText = buildQuoteSystemTimelineMessage(nextStatus, actorRole, extra);
        const convRef = db.collection(CONVERSATIONS_COLLECTION).doc(updatedQuote.conversationId);
        const nowTs = Date.now();
        await convRef.collection("messages").add({
          conversationId: updatedQuote.conversationId,
          senderId: userId,
          text: sysText,
          isSystem: true,
          createdAt: nowTs,
          status: "SENT",
        });
        await convRef.set(
          {
            lastMessage: { text: sysText.slice(0, 120), senderId: userId, timestamp: nowTs },
            updatedAt: nowTs,
          },
          { merge: true }
        );
      }

      return { success: true, request: updatedQuote };
    } catch (error) {
      safeLogger.error("[ArtisanQuotesService] updateQuoteRequestStatus error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible de mettre à jour le statut" };
    }
  }
}
