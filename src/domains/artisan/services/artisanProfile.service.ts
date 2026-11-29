import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import {
  ArtisanProfile,
  ArtisanStatus,
  ArtisanApplicationPayload,
} from "../../../types/artisan";
import {
  isValidAlgerianPhone,
  normalizeAlgerianPhone,
  syncArtisanUserLink,
  syncProfileChangesToOffers,
} from "./artisanProfileSync";
import { ArtisanProfileAssetsService } from "./artisanProfileAssets.service";
import { isSafeMediaUrl } from "../artisanValidation";
import { invalidateApprovedArtisansCache } from "./artisanPublic.service";

const ARTISANS_COLLECTION = "artisan_profiles";

export class ArtisanProfileService {
  static addService = ArtisanProfileAssetsService.addService.bind(ArtisanProfileAssetsService);
  static updateService = ArtisanProfileAssetsService.updateService.bind(ArtisanProfileAssetsService);
  static deleteService = ArtisanProfileAssetsService.deleteService.bind(ArtisanProfileAssetsService);
  static addPortfolioItem = ArtisanProfileAssetsService.addPortfolioItem.bind(ArtisanProfileAssetsService);
  static deletePortfolioItem = ArtisanProfileAssetsService.deletePortfolioItem.bind(ArtisanProfileAssetsService);

  static async applyArtisan(
    userId: string,
    userEmail: string,
    payload: ArtisanApplicationPayload
  ): Promise<{ success: boolean; profile?: ArtisanProfile; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };

    if (!isValidAlgerianPhone(payload.phone)) {
      return {
        success: false,
        error: "Numéro de téléphone algérien invalide (ex: 05/06/07 XX XX XX XX).",
      };
    }

    try {
      const cleanPhone = normalizeAlgerianPhone(payload.phone);
      const cleanWhatsapp = payload.whatsapp ? normalizeAlgerianPhone(payload.whatsapp) : "";
      const existingQuery = await db
        .collection(ARTISANS_COLLECTION)
        .where("userId", "==", userId)
        .limit(1)
        .get();

      const now = new Date().toISOString();

      if (!existingQuery.empty) {
        const existingDoc = existingQuery.docs[0];
        const existingData = existingDoc.data() as ArtisanProfile;
        const updatedStatus: ArtisanStatus =
          existingData.status === "approved" ? "approved" : "under_review";

        const updateData: Partial<ArtisanProfile> = {
          fullName: payload.fullName.trim(),
          professionalName: payload.professionalName?.trim() || "",
          phone: cleanPhone,
          whatsapp: cleanWhatsapp,
          bio: payload.bio.trim(),
          tradeId: payload.tradeId,
          tradeName: payload.tradeName,
          specialties: payload.specialties || [],
          yearsOfExperience: Math.max(0, Number(payload.yearsOfExperience) || 1),
          wilaya: payload.wilaya,
          wilayaCode: payload.wilayaCode,
          commune: payload.commune,
          serviceArea: payload.serviceArea || [payload.commune],
          address: payload.address || "",
          documents:
            payload.documents
              ?.filter((d) => isSafeMediaUrl(d.url))
              .map((d) => ({
                name: String(d.name || "Document").trim().slice(0, 120),
                type: d.type,
                url: d.url.trim(),
                uploadedAt: now,
                verified: false,
              })) ||
            existingData.documents ||
            [],
          status: updatedStatus,
          statusReason: "",
          updatedAt: now,
        };

        await existingDoc.ref.update(updateData);
        await syncArtisanUserLink(userId, existingDoc.id, payload.tradeName);
        return {
          success: true,
          profile: { ...existingData, ...updateData, id: existingDoc.id },
        };
      }

      const newProfile: Omit<ArtisanProfile, "id"> = {
        userId,
        email: userEmail,
        fullName: payload.fullName.trim(),
        professionalName: payload.professionalName?.trim() || "",
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        bio: payload.bio.trim(),
        tradeId: payload.tradeId,
        tradeName: payload.tradeName,
        specialties: payload.specialties || [],
        services: [],
        portfolio: [],
        yearsOfExperience: Math.max(0, Number(payload.yearsOfExperience) || 1),
        wilaya: payload.wilaya,
        wilayaCode: payload.wilayaCode,
        commune: payload.commune,
        serviceArea: payload.serviceArea || [payload.commune],
        address: payload.address || "",
        isAvailable: true,
        status: "pending",
        rating: 5.0,
        reviewCount: 0,
        viewsCount: 0,
        quoteRequestsCount: 0,
        completedJobsCount: 0,
        documents:
          payload.documents
            ?.filter((d) => isSafeMediaUrl(d.url))
            .map((d) => ({
              name: String(d.name || "Document").trim().slice(0, 120),
              type: d.type,
              url: d.url.trim(),
              uploadedAt: now,
              verified: false,
            })) || [],
        createdAt: now,
        updatedAt: now,
      };

      const docRef = await db.collection(ARTISANS_COLLECTION).add(newProfile);
      await syncArtisanUserLink(userId, docRef.id, payload.tradeName);
      return { success: true, profile: { id: docRef.id, ...newProfile } };
    } catch (error) {
      safeLogger.error("[ArtisanProfileService] applyArtisan error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Échec lors de la création de la demande" };
    }
  }

  static async getMyArtisanProfile(userId: string): Promise<ArtisanProfile | null> {
    if (!db) return null;
    try {
      const snapshot = await db
        .collection(ARTISANS_COLLECTION)
        .where("userId", "==", userId)
        .limit(1)
        .get();
      if (snapshot.empty) return null;
      const doc = snapshot.docs[0];
      return { id: doc.id, ...(doc.data() as Omit<ArtisanProfile, "id">) };
    } catch (error) {
      safeLogger.error("[ArtisanProfileService] getMyArtisanProfile error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  static async updateMyProfile(
    userId: string,
    updates: Partial<ArtisanProfile>
  ): Promise<{ success: boolean; profile?: ArtisanProfile; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    if (updates.phone !== undefined && updates.phone.trim() && !isValidAlgerianPhone(updates.phone)) {
      return { success: false, error: "Numéro de téléphone algérien invalide." };
    }

    try {
      const snapshot = await db
        .collection(ARTISANS_COLLECTION)
        .where("userId", "==", userId)
        .limit(1)
        .get();
      if (snapshot.empty) return { success: false, error: "Profil artisan introuvable" };

      const doc = snapshot.docs[0];
      const existing = doc.data() as ArtisanProfile;
      if (updates.avatarUrl && !isSafeMediaUrl(updates.avatarUrl)) {
        return { success: false, error: "URL d'avatar invalide (HTTPS requis)." };
      }
      if (updates.companyLogoUrl && !isSafeMediaUrl(updates.companyLogoUrl)) {
        return { success: false, error: "URL de logo invalide (HTTPS requis)." };
      }

      const sanitizedUpdates: Partial<ArtisanProfile> = {
        fullName: updates.fullName !== undefined ? updates.fullName.trim() : existing.fullName,
        professionalName:
          updates.professionalName !== undefined ? updates.professionalName.trim() : existing.professionalName,
        phone: updates.phone !== undefined ? normalizeAlgerianPhone(updates.phone) : existing.phone,
        whatsapp: updates.whatsapp !== undefined ? normalizeAlgerianPhone(updates.whatsapp) : existing.whatsapp,
        avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl.trim() : existing.avatarUrl,
        companyLogoUrl:
          updates.companyLogoUrl !== undefined ? updates.companyLogoUrl.trim() : existing.companyLogoUrl,
        bio: updates.bio !== undefined ? updates.bio.trim() : existing.bio,
        specialties: Array.isArray(updates.specialties) ? updates.specialties : existing.specialties,
        yearsOfExperience:
          updates.yearsOfExperience !== undefined ? Math.max(0, Number(updates.yearsOfExperience)) : existing.yearsOfExperience,
        wilaya: updates.wilaya || existing.wilaya,
        wilayaCode: updates.wilayaCode || existing.wilayaCode,
        commune: updates.commune || existing.commune,
        serviceArea: Array.isArray(updates.serviceArea) ? updates.serviceArea : existing.serviceArea,
        address: updates.address !== undefined ? updates.address : existing.address,
        isAvailable: updates.isAvailable !== undefined ? Boolean(updates.isAvailable) : existing.isAvailable,
        updatedAt: new Date().toISOString(),
      };

      await doc.ref.update(sanitizedUpdates);
      invalidateApprovedArtisansCache();
      const merged: ArtisanProfile = { ...existing, ...sanitizedUpdates, id: doc.id };

      await syncProfileChangesToOffers(doc.id, {
        artisanName: merged.professionalName || merged.fullName,
        artisanAvatarUrl: merged.avatarUrl || "",
        artisanYearsExp: merged.yearsOfExperience,
        isAvailable: merged.isAvailable,
      });

      return { success: true, profile: merged };
    } catch (error) {
      safeLogger.error("[ArtisanProfileService] updateMyProfile error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Échec de la mise à jour du profil" };
    }
  }
}
