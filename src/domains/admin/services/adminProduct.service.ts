import { admin, db } from "../../../config/firebase-admin";
import { clearProductCatalogCache } from "../../product/controllers/productCatalog.controller";
import { clearProductStoreCache } from "../../product/controllers/productStore.controller";
import { clearProductSearchCache } from "../../../services/ProductSearchService";
import { PRODUCT_STATUSES } from "../../product/product.status";

export function checkProductExternalContact(text: string): boolean {
  if (!text) return false;
  const phoneRegex = /(?:\+?213|0)(?:5|6|7)[0-9]{8}/;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/i;
  const socialRegex = /(facebook|instagram|viber|whatsapp|telegram|tiktok|page\s*fb)/i;
  return phoneRegex.test(text) || emailRegex.test(text) || urlRegex.test(text) || socialRegex.test(text);
}

export interface AdminProductDoc {
  title?: string;
  description?: string;
  images?: string[];
  price?: number;
  stock?: number;
  specifications?: Record<string, unknown>;
  wilaya?: string;
  sellerId?: string;
  [key: string]: unknown;
}

export class AdminProductService {
  static async listCategoriesSimple() {
    const categoriesSnap = await db.collection("categories").limit(200).get();
    return categoriesSnap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: (data.name as string) || doc.id,
        slug: (data.slug as string) || doc.id,
      };
    });
  }

  static async listTags() {
    const snap = await db.collection("tags").limit(200).get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  static async createTag(data: { name: string; slug: string }) {
    const tagRef = await db.collection("tags").add({
      name: data.name,
      slug: data.slug,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { id: tagRef.id, name: data.name, slug: data.slug };
  }

  static async deleteTag(tagId: string) {
    await db.collection("tags").doc(tagId).delete();
  }

  static async recalculateProductScores({ adminId }: { adminId: string }) {
    let updatedCount = 0;
    const pageSize = 400;
    let lastDoc: admin.firestore.QueryDocumentSnapshot | null = null;

    while (true) {
      let queryRef: admin.firestore.Query = db.collection("products").limit(pageSize);
      if (lastDoc && typeof queryRef.startAfter === "function") {
        queryRef = queryRef.startAfter(lastDoc);
      }

      const productsSnap = await queryRef.get();
      if (productsSnap.empty) break;

      const batch = db.batch();
      let opCount = 0;

      for (const doc of productsSnap.docs) {
        const p = doc.data() as AdminProductDoc;
        let score = 0;

        if (p.title && p.title.trim().length >= 10) score += 15;
        if (p.description && p.description.trim().length >= 50) score += 20;
        if (Array.isArray(p.images) && p.images.length >= 3) score += 20;
        else if (Array.isArray(p.images) && p.images.length >= 1) score += 10;
        if (p.price && p.price > 0) score += 15;
        if (p.stock !== undefined && p.stock > 0) score += 10;
        if (p.specifications && typeof p.specifications === "object" && Object.keys(p.specifications).length > 0) score += 10;
        if (p.wilaya) score += 10;

        score = Math.min(100, Math.max(0, score));

        batch.update(doc.ref, {
          qualityScore: score,
          qualityScoreCalculatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        opCount++;
        updatedCount++;
      }

      if (opCount > 0) {
        await batch.commit();
      }

      if (productsSnap.docs.length < pageSize) break;
      lastDoc = productsSnap.docs[productsSnap.docs.length - 1];
      if (!lastDoc || typeof db.collection("products").startAfter !== "function") break;
    }

    await db.collection("audit_logs").add({
      type: "SYSTEM_RECALCULATE",
      action: "RECALCULATE_PRODUCT_SCORES",
      adminId,
      details: `${updatedCount} produits recalculés`,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { count: updatedCount };
  }

  static async approveProduct({ productId, adminId }: { productId: string; adminId: string }) {
    const productRef = db.collection("products").doc(productId);
    const productSnap = await productRef.get();

    if (!productSnap.exists) {
      throw new Error("Produit non trouvé");
    }

    const pData = productSnap.data() || {};
    const approvedName = ((pData.name || pData.title || "") as string).trim();
    const approvedDescription = ((pData.description || "") as string).trim();
    const fullTextToScan = `${pData.title || ""} ${pData.name || ""} ${pData.description || ""} ${JSON.stringify(pData.specifications || {})}`;
    if (checkProductExternalContact(fullTextToScan)) {
      throw new Error("Validation impossible : le produit contient des coordonnées externes (numéro algérien, email ou réseaux sociaux). Le vendeur doit les retirer.");
    }

    const existingTranslations = (pData.translations as Record<string, Record<string, string>>) || {};
    const updatedTranslations = {
      ...existingTranslations,
      ...(approvedName || approvedDescription ? {
        fr: {
          name: approvedName,
          description: approvedDescription,
        }
      } : {})
    };

    await productRef.update({
      status: "active",
      isApproved: true,
      name: approvedName,
      title: approvedName,
      translations: updatedTranslations,
      moderationType: admin.firestore.FieldValue.delete(),
      approvedAt: admin.firestore.FieldValue.serverTimestamp(),
      approvedBy: adminId,
    });

    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();

    if (pData.sellerId) {
      await db.collection("user_notifications").add({
        recipientId: pData.sellerId,
        type: "PRODUCT_APPROVED",
        title: "Produit approuvé ! 🎉",
        message: `Votre produit "${pData.title || "Produit"}" a été validé et est maintenant en ligne sur Olmart.`,
        productId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        read: false,
      });
    }

    await db.collection("audit_logs").add({
      type: "PRODUCT_MODERATION",
      action: "PUBLISHED",
      productId,
      adminId,
      details: "Produit approuvé par administrateur",
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  }

  static async rejectProduct({
    productId,
    adminId,
    rejectionReasons,
    comment,
  }: {
    productId: string;
    adminId: string;
    rejectionReasons: string[];
    comment?: string;
  }) {
    const productRef = db.collection("products").doc(productId);
    const productSnap = await productRef.get();

    if (!productSnap.exists) {
      throw new Error("Produit non trouvé");
    }

    const pData = productSnap.data() || {};

    await productRef.update({
      status: "rejected",
      isApproved: false,
      rejectionReasons,
      rejectionComment: comment || "",
      rejectedAt: admin.firestore.FieldValue.serverTimestamp(),
      rejectedBy: adminId,
    });

    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();

    if (pData.sellerId) {
      await db.collection("user_notifications").add({
        recipientId: pData.sellerId,
        type: "PRODUCT_REJECTED",
        title: "Produit non validé ⚠️",
        message: `Votre produit "${pData.title || "Produit"}" n'a pas été validé. Raisons : ${rejectionReasons.join(", ")}.`,
        productId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        read: false,
      });
    }

    await db.collection("audit_logs").add({
      type: "PRODUCT_MODERATION",
      action: "REJECTED",
      productId,
      adminId,
      details: `Produit rejeté: ${rejectionReasons.join(", ")}`,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  }

  static async listProducts({
    status = "pending",
    limit = 25,
    startAfter,
    category,
  }: {
    status?: "pending" | "active" | "rejected" | "pending_deletion";
    limit?: number;
    startAfter?: string;
    category?: string;
  }) {
    let queryRef: admin.firestore.Query = db.collection("products");

    if (status === "pending") {
      queryRef = queryRef.where("status", "in", ["pending", "in_review", "draft"]);
    } else if (status === "active") {
      queryRef = queryRef.where("status", "==", PRODUCT_STATUSES.ACTIVE);
    } else if (status === "rejected") {
      queryRef = queryRef.where("status", "==", "rejected");
    } else if (status === "pending_deletion") {
      queryRef = queryRef.where("status", "==", "pending_deletion");
    }

    if (category && category !== "Tous") {
      queryRef = queryRef.where("category", "==", category);
    }

    const fetchLimit = Math.min(Math.max(1, limit), 100);
    queryRef = queryRef.limit(fetchLimit + 1);

    if (startAfter) {
      const startDoc = await db.collection("products").doc(startAfter).get();
      if (startDoc.exists) {
        queryRef = queryRef.startAfter(startDoc);
      }
    }

    const snap = await queryRef.get();
    const docs = snap.docs;
    const hasMore = docs.length > fetchLimit;
    const resultDocs = hasMore ? docs.slice(0, fetchLimit) : docs;
    const lastVisibleId = resultDocs.length > 0 && hasMore ? resultDocs[resultDocs.length - 1].id : null;

    const products = resultDocs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        name: data.name || data.title || "",
        title: data.title || data.name || "",
      };
    });

    return {
      success: true,
      products,
      lastVisibleId,
    };
  }

  static async deleteProduct({ productId, adminId }: { productId: string; adminId: string }) {
    const productRef = db.collection("products").doc(productId);
    const snap = await productRef.get();
    if (!snap.exists) {
      throw new Error("Produit non trouvé");
    }
    await productRef.update({
      status: "deleted",
      isDeleted: true,
      deletedAt: admin.firestore.FieldValue.serverTimestamp(),
      deletedBy: adminId,
    });
    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();
    await db.collection("audit_logs").add({
      type: "PRODUCT_MODERATION",
      action: "SOFT_DELETE",
      productId,
      adminId,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { success: true };
  }

  static async denyDeleteProduct({ productId, adminId }: { productId: string; adminId: string }) {
    const productRef = db.collection("products").doc(productId);
    const snap = await productRef.get();
    if (!snap.exists) {
      throw new Error("Produit non trouvé");
    }
    await productRef.update({
      status: "active",
      isApproved: true,
      deletionRequested: false,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    clearProductCatalogCache();
    clearProductStoreCache();
    clearProductSearchCache();
    await db.collection("audit_logs").add({
      type: "PRODUCT_MODERATION",
      action: "DENY_DELETE",
      productId,
      adminId,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { success: true };
  }

  static async listCategoriesFull() {
    const categoriesSnap = await db.collection("categories").limit(200).get();
    return categoriesSnap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  }

  static async updateCategoryCommission({
    categoryId,
    commissionRate,
    adminId,
  }: {
    categoryId: string;
    commissionRate: number;
    adminId: string;
  }) {
    if (typeof commissionRate !== "number" || !Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100) {
      throw new Error("Taux de commission invalide : doit être un nombre entre 0 et 100.");
    }
    const validatedRate = Math.round(commissionRate * 100) / 100;

    await db.collection("categories").doc(categoryId).update({
      commissionRate: validatedRate,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await db.collection("audit_logs").add({
      type: "CATEGORY_MODERATION",
      action: "UPDATE_COMMISSION",
      categoryId,
      adminId,
      details: { commissionRate: validatedRate },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  }
}
