import crypto from "crypto";
import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import {
  ArtisanProfile,
  ArtisanService,
  ArtisanPortfolioItem,
} from "../../../types/artisan";
import { isSafeMediaUrl } from "../artisanValidation";

const ARTISANS_COLLECTION = "artisan_profiles";

async function loadProfileByUserId(userId: string): Promise<ArtisanProfile | null> {
  if (!db) return null;
  const snapshot = await db
    .collection(ARTISANS_COLLECTION)
    .where("userId", "==", userId)
    .limit(1)
    .get();
  if (snapshot.empty) return null;
  const doc = snapshot.docs[0];
  return { id: doc.id, ...(doc.data() as Omit<ArtisanProfile, "id">) };
}

export class ArtisanProfileAssetsService {
  static async addService(
    userId: string,
    serviceData: Omit<ArtisanService, "id" | "artisanId" | "createdAt">
  ): Promise<{ success: boolean; service?: ArtisanService; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    if (!serviceData.title?.trim()) {
      return { success: false, error: "Le titre de la prestation est requis." };
    }
    try {
      const profile = await loadProfileByUserId(userId);
      if (!profile) return { success: false, error: "Profil artisan introuvable" };

      const newService: ArtisanService = {
        id: `srv_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
        artisanId: profile.id,
        title: serviceData.title.trim().slice(0, 120),
        categoryId: serviceData.categoryId || profile.tradeId,
        description: (serviceData.description || "").trim().slice(0, 1000),
        priceStartingFrom: serviceData.priceStartingFrom ? Number(serviceData.priceStartingFrom) : undefined,
        priceUnit: serviceData.priceUnit || "prestation",
        estimatedDuration: serviceData.estimatedDuration?.trim() || "",
        isActive: serviceData.isActive !== false,
        createdAt: new Date().toISOString(),
      };

      await db.collection(ARTISANS_COLLECTION).doc(profile.id).update({
        services: [...(profile.services || []), newService],
        updatedAt: new Date().toISOString(),
      });
      return { success: true, service: newService };
    } catch (error) {
      safeLogger.error("[ArtisanProfileAssetsService] addService error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible d'ajouter le service" };
    }
  }

  static async updateService(
    userId: string,
    serviceId: string,
    serviceData: Partial<ArtisanService>
  ): Promise<{ success: boolean; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    try {
      const profile = await loadProfileByUserId(userId);
      if (!profile) return { success: false, error: "Profil artisan introuvable" };

      const services = [...(profile.services || [])];
      const index = services.findIndex((s) => s.id === serviceId);
      if (index === -1) return { success: false, error: "Service introuvable" };

      const current = services[index];
      services[index] = {
        ...current,
        title:
          serviceData.title !== undefined && serviceData.title.trim()
            ? serviceData.title.trim().slice(0, 120)
            : current.title,
        description:
          serviceData.description !== undefined
            ? serviceData.description.trim().slice(0, 1000)
            : current.description,
        priceStartingFrom:
          serviceData.priceStartingFrom !== undefined
            ? Number(serviceData.priceStartingFrom) || undefined
            : current.priceStartingFrom,
        priceUnit: serviceData.priceUnit || current.priceUnit,
        estimatedDuration:
          serviceData.estimatedDuration !== undefined
            ? serviceData.estimatedDuration.trim().slice(0, 80)
            : current.estimatedDuration,
        isActive: serviceData.isActive !== undefined ? Boolean(serviceData.isActive) : current.isActive,
        id: serviceId,
        artisanId: profile.id,
      };
      await db.collection(ARTISANS_COLLECTION).doc(profile.id).update({
        services,
        updatedAt: new Date().toISOString(),
      });
      return { success: true };
    } catch (error) {
      safeLogger.error("[ArtisanProfileAssetsService] updateService error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible de modifier le service" };
    }
  }

  static async deleteService(userId: string, serviceId: string): Promise<{ success: boolean; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    try {
      const profile = await loadProfileByUserId(userId);
      if (!profile) return { success: false, error: "Profil artisan introuvable" };

      await db.collection(ARTISANS_COLLECTION).doc(profile.id).update({
        services: (profile.services || []).filter((s) => s.id !== serviceId),
        updatedAt: new Date().toISOString(),
      });
      return { success: true };
    } catch (error) {
      safeLogger.error("[ArtisanProfileAssetsService] deleteService error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible de supprimer le service" };
    }
  }

  static async addPortfolioItem(
    userId: string,
    itemData: Omit<ArtisanPortfolioItem, "id">
  ): Promise<{ success: boolean; item?: ArtisanPortfolioItem; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    if (!itemData.title?.trim() || !itemData.imageUrl?.trim() || !isSafeMediaUrl(itemData.imageUrl)) {
      return { success: false, error: "Titre et image valide (HTTPS) requis pour la réalisation." };
    }
    try {
      const profile = await loadProfileByUserId(userId);
      if (!profile) return { success: false, error: "Profil artisan introuvable" };

      const newItem: ArtisanPortfolioItem = {
        id: `port_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
        title: itemData.title.trim().slice(0, 120),
        description: itemData.description?.trim().slice(0, 600) || "",
        imageUrl: itemData.imageUrl.trim(),
        category: itemData.category?.trim() || profile.tradeName,
        date: itemData.date || new Date().toISOString().split("T")[0],
      };

      await db.collection(ARTISANS_COLLECTION).doc(profile.id).update({
        portfolio: [...(profile.portfolio || []), newItem],
        updatedAt: new Date().toISOString(),
      });
      return { success: true, item: newItem };
    } catch (error) {
      safeLogger.error("[ArtisanProfileAssetsService] addPortfolioItem error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible d'ajouter la réalisation" };
    }
  }

  static async deletePortfolioItem(userId: string, itemId: string): Promise<{ success: boolean; error?: string }> {
    if (!db) return { success: false, error: "Base de données non disponible" };
    try {
      const profile = await loadProfileByUserId(userId);
      if (!profile) return { success: false, error: "Profil artisan introuvable" };

      await db.collection(ARTISANS_COLLECTION).doc(profile.id).update({
        portfolio: (profile.portfolio || []).filter((item) => item.id !== itemId),
        updatedAt: new Date().toISOString(),
      });
      return { success: true };
    } catch (error) {
      safeLogger.error("[ArtisanProfileAssetsService] deletePortfolioItem error", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: "Impossible de supprimer la réalisation" };
    }
  }
}
