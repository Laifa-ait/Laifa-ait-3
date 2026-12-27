import { db, admin } from "../../../config/firebase-admin";
import type { StoreConfig, StoreLayoutDocument, StoreLayoutVersion, StoreHistoryEntry, StudioDataResponse, MediaGalleryItem, CustomPageSection, StoreCustomPageItem } from "../customPage.types";
import { LegacyStoreAdapter, stripUndefinedDeep } from "./legacyStore.adapter";
import { StorePublicService, invalidatePublicStorefrontCache } from "./storePublic.service";
import { safeLogger } from "../../../utils/logger";
import { sanitizeStudioPayloadDeep, sanitizePixelId } from "../../../security/studioCyberSecurity";
import { extractAllReferencedProductIds } from "../../../security/storeVipAccessGuard";
import { validateAndSanitizePuckLayout, validateCustomPagesPuckLayouts } from "../../../security/puckLayoutValidator";
import { withFirestoreDeadline } from "../../../utils/firestoreDeadline";
import { deduplicateOversizedHeroMedia, OVERSIZED_INLINE_MEDIA_ERROR_MSG } from "../../../security/studioInlineMediaGuard";
import { assertTotalLayoutDocSize, prepareDraftPayload, runStudioTransaction, stableStringify, STUDIO_DRAFT_MERGE_FIELDS, STUDIO_OWNERSHIP_DEADLINE_MS, STUDIO_TX_DEADLINE_MS } from "./storeLayout.tx";

const MAX_HISTORY_RETENTION = 10;

export class StoreLayoutService {
  static async getOrInitStudioData(sellerId: string): Promise<StudioDataResponse> {
    const [configDoc, layoutDoc, userDoc, pubDoc, sellerProductsRes, historySnap] = await withFirestoreDeadline(Promise.all([
      db.collection("store_configs").doc(sellerId).get(),
      db.collection("store_layouts").doc(sellerId).get(),
      db.collection("users").doc(sellerId).get(),
      db.collection("publicProfiles").doc(sellerId).get(),
      withFirestoreDeadline(StorePublicService.fetchSellerPublicProductsPaginated(sellerId, { limit: 50 }), 5_000, "studio.products").catch(() => ({ products: [], nextCursor: null, totalCount: 0 })),
      db.collection("store_layouts").doc(sellerId).collection("history").orderBy("versionNumber", "desc").limit(MAX_HISTORY_RETENTION).get(),
    ]), STUDIO_TX_DEADLINE_MS, "studio.load");

    const activeProductIds = sellerProductsRes.products.map((p) => p.id);
    let storeConfig: StoreConfig;
    let layoutDocData: StoreLayoutDocument;

    if (!configDoc.exists) {
      safeLogger.info(`[StoreStudio] Initializing legacy store config for seller: ${sellerId}`);
      storeConfig = stripUndefinedDeep(LegacyStoreAdapter.buildStoreConfig(sellerId, userDoc.data() || {}, pubDoc.data() || {}));
      await db.runTransaction(async (t) => {
        const slugRef = db.collection("store_slugs").doc(storeConfig.shopSlug);
        const slugDoc = await t.get(slugRef);
        if (!slugDoc.exists) t.set(slugRef, { sellerId, slug: storeConfig.shopSlug, createdAt: admin.firestore.FieldValue.serverTimestamp() });
        t.set(db.collection("store_configs").doc(sellerId), storeConfig);
      });
    } else storeConfig = configDoc.data() as StoreConfig;

    if (!layoutDoc.exists) {
      safeLogger.info(`[StoreStudio] Initializing legacy draft layout for seller: ${sellerId}`);
      const initialDraft = stripUndefinedDeep({ ...LegacyStoreAdapter.buildInitialLayoutVersion(storeConfig, activeProductIds), draftRevision: 1 });
      layoutDocData = { sellerId, draft: initialDraft, published: null, currentVersion: 1, updatedAt: new Date().toISOString() };
      await db.collection("store_layouts").doc(sellerId).set(layoutDocData);
    } else layoutDocData = layoutDoc.data() as StoreLayoutDocument;

    const historyList: StoreHistoryEntry[] = historySnap.docs.map((d) => {
      const data = d.data();
      return {
        versionId: d.id, versionNumber: data.versionNumber || 1, sellerId,
        snapshot: data.snapshot, publishedAt: data.publishedAt || new Date().toISOString(), changeSummary: data.changeSummary,
      };
    });

    const mediaGallery: MediaGalleryItem[] = [];
    if (Array.isArray(storeConfig.mediaGallery)) {
      storeConfig.mediaGallery.forEach((item) => { if (item?.url && !mediaGallery.some((m) => m.id === item.id)) mediaGallery.push(item); });
    }
    if (storeConfig.logoUrl && !mediaGallery.some((m) => m.url === storeConfig.logoUrl)) mediaGallery.push({ id: "logo", url: storeConfig.logoUrl, type: "image", name: "Logo officiel", uploadedAt: storeConfig.updatedAt });
    if (storeConfig.bannerUrl && !mediaGallery.some((m) => m.url === storeConfig.bannerUrl)) mediaGallery.push({ id: "banner", url: storeConfig.bannerUrl, type: "image", name: "Bannière d'en-tête", uploadedAt: storeConfig.updatedAt });
    sellerProductsRes.products.forEach((p) => {
      if (p.image && !mediaGallery.some((m) => m.url === p.image)) mediaGallery.push({ id: `prod_${p.id}`, url: p.image, type: "image", name: String(p.name || p.title || "Produit"), uploadedAt: storeConfig.updatedAt });
    });
    return { storeConfig, draftLayout: layoutDocData.draft, publishedLayout: layoutDocData.published, historyList, mediaGallery };
  }

  static async verifyProductOwnership(sellerId: string, sections: CustomPageSection[], customPages?: StoreCustomPageItem[], extraProductIds?: string[]): Promise<void> {
    const idList = Array.from(new Set([...extractAllReferencedProductIds(sections, customPages), ...(extraProductIds || [])]));
    if (idList.length === 0) return;
    const chunks: string[][] = [];
    for (let i = 0; i < idList.length; i += 30) chunks.push(idList.slice(i, i + 30));
    const snaps = await Promise.all(chunks.map((chunk) => db.collection("products").where(admin.firestore.FieldPath.documentId(), "in", chunk).get()));
    snaps.forEach((snap, idx) => {
      const docMap = new Map<string, Record<string, unknown>>(snap.docs.map((doc) => [doc.id, doc.data() || {}]));
      for (const reqId of chunks[idx]) {
        const prod = docMap.get(reqId);
        if (!prod) { safeLogger.warn(`[StoreStudio] Skipping ownership check for missing product '${reqId}' in '${sellerId}'`); continue; }
        const ownerId = [prod.sellerId, prod.sellerUid, prod.userId, prod.storeId, prod.shopId].find((v): v is string => typeof v === "string" && v.trim().length > 0)?.trim() || "";
        if (ownerId && ownerId !== sellerId) throw new Error(`Violation d'accès : Le produit '${reqId}' n'appartient pas à votre boutique.`);
      }
    });
  }

  static async updateStoreConfig(sellerId: string, rawPayload: Partial<StoreConfig>): Promise<StoreConfig> {
    const payload = sanitizeStudioPayloadDeep(rawPayload);
    if (Array.isArray(payload.customPages) && payload.customPages.length > 0) {
      const checkedPages = validateCustomPagesPuckLayouts(payload.customPages);
      payload.customPages = checkedPages.pages;
      await withFirestoreDeadline(this.verifyProductOwnership(sellerId, [], payload.customPages, checkedPages.referencedProductIds), STUDIO_OWNERSHIP_DEADLINE_MS, "studio.configOwnership");
    }
    const mergedConfig = await runStudioTransaction("studio.updateConfig", sellerId, async (t) => {
      const configRef = db.collection("store_configs").doc(sellerId);
      const existingConfigDoc = await t.get(configRef);
      const existingConfig = existingConfigDoc.exists ? (existingConfigDoc.data() as StoreConfig) : null;
      const targetSlug = payload.shopSlug || existingConfig?.shopSlug;
      if (targetSlug && targetSlug !== existingConfig?.shopSlug) {
        const newSlugRef = db.collection("store_slugs").doc(targetSlug);
        const newSlugDoc = await t.get(newSlugRef);
        if (newSlugDoc.exists && newSlugDoc.data()?.sellerId !== sellerId) throw new Error(`Le lien personnalisé '${targetSlug}' est déjà utilisé par une autre boutique.`);
        t.set(newSlugRef, { sellerId, slug: targetSlug, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        if (existingConfig?.shopSlug) t.delete(db.collection("store_slugs").doc(existingConfig.shopSlug));
      }
      const baseConfig = existingConfig || LegacyStoreAdapter.buildStoreConfig(sellerId, {});
      const rawPixels = { ...(baseConfig.pixelsConfig || {}), ...(payload.pixelsConfig || {}) };
      const sanitizedPixels = { metaPixelId: sanitizePixelId(rawPixels.metaPixelId), tiktokPixelId: sanitizePixelId(rawPixels.tiktokPixelId), ga4MeasurementId: sanitizePixelId(rawPixels.ga4MeasurementId) };
      const resolvedOgImage = payload.seo?.ogImage !== undefined ? payload.seo.ogImage.trim() : (baseConfig.seo?.ogImage || "");
      const nextConfig = stripUndefinedDeep<StoreConfig>({
        ...baseConfig, ...payload,
        theme: { ...baseConfig.theme, ...(payload.theme || {}) },
        seo: { metaTitle: payload.seo?.metaTitle ?? baseConfig.seo?.metaTitle ?? "", metaDescription: payload.seo?.metaDescription ?? baseConfig.seo?.metaDescription ?? "", ...(resolvedOgImage ? { ogImage: resolvedOgImage } : {}) },
        ...(payload.announcementBar || baseConfig.announcementBar ? { announcementBar: { ...(baseConfig.announcementBar || { enabled: false, text: "" }), ...(payload.announcementBar || {}) } } : {}),
        ...(payload.headerConfig || baseConfig.headerConfig ? { headerConfig: { ...(baseConfig.headerConfig || { layout: "left", sticky: true, showSearch: true, showTrustBar: true, navLinks: [] }), ...(payload.headerConfig || {}) } } : {}),
        ...(payload.commerceConfig || baseConfig.commerceConfig ? { commerceConfig: { ...(baseConfig.commerceConfig || { codEnabled: true, whatsappOrderEnabled: false }), ...(payload.commerceConfig || {}) } } : {}),
        ...(payload.storeStatus || baseConfig.storeStatus ? { storeStatus: { ...(baseConfig.storeStatus || { mode: "open" }), ...(payload.storeStatus || {}) } } : {}),
        ...(payload.pixelsConfig || baseConfig.pixelsConfig ? { pixelsConfig: sanitizedPixels } : {}),
        socialLinks: { ...(baseConfig.socialLinks || {}), ...(payload.socialLinks || {}) },
        contacts: { ...(baseConfig.contacts || {}), ...(payload.contacts || {}) },
        sellerId, updatedAt: new Date().toISOString(),
      });
      t.set(configRef, nextConfig);
      const syncFields: Record<string, unknown> = {
        shopName: nextConfig.shopName, storeName: nextConfig.shopName, displayName: nextConfig.shopName,
        shopSlug: nextConfig.shopSlug, slug: nextConfig.shopSlug,
        shopDescription: nextConfig.shopDescription || "", description: nextConfig.shopDescription || "",
        wilaya: nextConfig.wilaya || "", commune: nextConfig.commune || "",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        ...(payload.logoUrl !== undefined || nextConfig.logoUrl ? { logoUrl: nextConfig.logoUrl || "", photoURL: nextConfig.logoUrl || "", avatarUrl: nextConfig.logoUrl || "" } : {}),
        ...(payload.bannerUrl !== undefined || nextConfig.bannerUrl ? { bannerUrl: nextConfig.bannerUrl || "", coverUrl: nextConfig.bannerUrl || "" } : {}),
      };
      t.set(db.collection("users").doc(sellerId), syncFields, { merge: true });
      t.set(db.collection("publicProfiles").doc(sellerId), syncFields, { merge: true });
      return nextConfig;
    });
    invalidatePublicStorefrontCache(sellerId, mergedConfig.shopSlug);
    return mergedConfig;
  }

  static async saveDraftLayout(
    sellerId: string, sections: CustomPageSection[],
    options?: { puckData?: Record<string, unknown>; puckSchemaVersion?: number; expectedRevision?: number; expectedUpdatedAt?: string; forceOverwrite?: boolean }
  ): Promise<StoreLayoutVersion> {
    const cleanSections = deduplicateOversizedHeroMedia(stripUndefinedDeep(sanitizeStudioPayloadDeep(sections))).sections;
    const validatedPuck = options?.puckData ? validateAndSanitizePuckLayout(options.puckData) : null;
    const incomingPuck = validatedPuck ? (validatedPuck.puckData as unknown as Record<string, unknown>) : undefined;
    const { incomingSectionsJson, incomingPuckJson, sectionsBytes, puckBytes, largestSectionBytes, largestSectionType, mediaMeta } = prepareDraftPayload(cleanSections, incomingPuck);
    if (mediaMeta.hasOversizedInlineDataUri) {
      safeLogger.warn("⚠️ [StoreStudio] Draft rejected: oversized inline data URI", { sellerId, sectionsBytes, puckBytes, largestSectionBytes, largestSectionType, ...mediaMeta });
      throw new Error(`${OVERSIZED_INLINE_MEDIA_ERROR_MSG} (${mediaMeta.largestFieldPath || "section"} • ~${Math.round((mediaMeta.largestFieldBytes ?? 0) / 1024)} Ko)`);
    }
    await withFirestoreDeadline(this.verifyProductOwnership(sellerId, cleanSections, undefined, validatedPuck?.referencedProductIds), STUDIO_OWNERSHIP_DEADLINE_MS, "studio.draftOwnership");
    const layoutRef = db.collection("store_layouts").doc(sellerId);
    const outcome = await runStudioTransaction("studio.saveDraft", sellerId, async (t, tx) => {
      tx.setPhase("read");
      const layoutDoc = await t.get(layoutRef);
      tx.assertActive();
      const currentData = layoutDoc.data() as StoreLayoutDocument | undefined;
      const currentDraftRev = currentData?.draft?.draftRevision ?? 0;
      const preservedPuckData = incomingPuck ?? currentData?.draft?.puckData;
      const preservedPuckVersion = incomingPuck ? (options?.puckSchemaVersion ?? validatedPuck?.puckData.root.props.schemaVersion) : currentData?.draft?.puckSchemaVersion;
      const puckUnchanged = incomingPuck === undefined || stableStringify(currentData?.draft?.puckData ?? null) === incomingPuckJson;
      if (!options?.forceOverwrite && currentData?.draft && stableStringify(currentData.draft.sections ?? []) === incomingSectionsJson && puckUnchanged) return { draft: currentData.draft, changed: false };
      if (!options?.forceOverwrite) {
        if (typeof options?.expectedRevision === "number" && currentDraftRev > 0 && options.expectedRevision !== currentDraftRev) throw new Error(`Conflit de version (CONFLICT_NEWER_VERSION) : serveur rév. #${currentDraftRev} vs locale #${options.expectedRevision}.`);
        if (options?.expectedUpdatedAt && currentData?.draft?.updatedAt && options.expectedUpdatedAt !== currentData.draft.updatedAt) throw new Error(`Conflit de version (CONFLICT_NEWER_VERSION) : modifié (${currentData.draft.updatedAt}).`);
      }
      const draftVersion: StoreLayoutVersion = stripUndefinedDeep({
        versionNumber: currentData?.currentVersion || 1, draftRevision: currentDraftRev + 1, sections: cleanSections, status: "draft" as const, updatedAt: new Date().toISOString(),
        ...(preservedPuckData ? { puckData: preservedPuckData, ...(preservedPuckVersion !== undefined ? { puckSchemaVersion: preservedPuckVersion } : {}) } : {}),
      });
      assertTotalLayoutDocSize(draftVersion, currentData?.published);
      tx.setPhase("write");
      t.set(layoutRef, { sellerId, draft: draftVersion, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { mergeFields: [...STUDIO_DRAFT_MERGE_FIELDS] });
      return { draft: draftVersion, changed: true };
    }, { retryOnTimeout: true, meta: { sectionsBytes, puckBytes, largestSectionBytes, largestSectionType, ...mediaMeta } });
    if (outcome.changed) invalidatePublicStorefrontCache(sellerId);
    return outcome.draft;
  }

  static async publishLayout(sellerId: string, changeSummary?: string, expectedRevision?: number): Promise<StoreLayoutVersion> {
    const layoutRef = db.collection("store_layouts").doc(sellerId);
    const [preSnap, configSnap] = await withFirestoreDeadline(Promise.all([layoutRef.get(), db.collection("store_configs").doc(sellerId).get().catch(() => null)]), 8_000, "studio.publishPreRead");
    if (!preSnap.exists) throw new Error("Aucun agencement trouvé pour cette boutique.");
    const preData = preSnap.data() as StoreLayoutDocument;
    if (!preData.draft?.sections?.length) throw new Error("Le brouillon est vide. Impossible de publier un agencement sans sections.");
    await withFirestoreDeadline(this.verifyProductOwnership(sellerId, preData.draft.sections), 8_000, "studio.publishOwnership");
    const shopSlug = configSnap?.exists ? (configSnap.data() as StoreConfig | undefined)?.shopSlug : undefined;

    const publishedVersion = await runStudioTransaction("studio.publishCommit", sellerId, async (t, tx) => {
      const doc = await t.get(layoutRef);
      tx.assertActive();
      if (!doc.exists) throw new Error("Aucun agencement trouvé pour cette boutique.");
      const data = doc.data() as StoreLayoutDocument;
      if (!data.draft?.sections?.length) throw new Error("Le brouillon est vide. Impossible de publier un agencement sans sections.");
      if (typeof expectedRevision === "number" && typeof data.draft.draftRevision === "number" && data.draft.draftRevision !== expectedRevision) {
        throw new Error(`Conflit de révision (CONFLICT_NEWER_VERSION) lors de la publication : rév. serveur #${data.draft.draftRevision} vs soumise #${expectedRevision}.`);
      }
      const newVersionNumber = (data.currentVersion || 1) + 1;
      const nextPublished: StoreLayoutVersion = stripUndefinedDeep({
        versionNumber: newVersionNumber, sections: data.draft.sections, status: "published" as const,
        ...(data.draft.puckData ? { puckData: data.draft.puckData, puckSchemaVersion: data.draft.puckSchemaVersion ?? 3 } : {}),
        publishedAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        changeSummary: changeSummary || "Mise en ligne de l'agencement",
      });
      assertTotalLayoutDocSize(data.draft, nextPublished);
      t.update(layoutRef, { published: nextPublished, currentVersion: newVersionNumber, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      t.set(layoutRef.collection("history").doc(String(newVersionNumber)), {
        versionNumber: newVersionNumber, sellerId, snapshot: nextPublished,
        publishedAt: nextPublished.publishedAt, changeSummary: nextPublished.changeSummary,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return nextPublished;
    });
    invalidatePublicStorefrontCache(sellerId, shopSlug);
    return publishedVersion;
  }

  static async rollbackLayout(sellerId: string, versionNumber: number, expectedRevision?: number): Promise<StoreLayoutVersion> {
    const layoutRef = db.collection("store_layouts").doc(sellerId);
    const historyRef = layoutRef.collection("history").doc(String(versionNumber));
    const historyPreSnap = await withFirestoreDeadline(historyRef.get(), 8_000, "studio.rollbackPreRead");
    if (!historyPreSnap.exists) throw new Error(`La version historique #${versionNumber} est introuvable.`);
    await withFirestoreDeadline(this.verifyProductOwnership(sellerId, (historyPreSnap.data()?.snapshot as StoreLayoutVersion)?.sections || []), 8_000, "studio.rollbackOwnership");

    const restoredDraft = await runStudioTransaction("studio.rollbackCommit", sellerId, async (t, tx) => {
      const [layoutDoc, historyDoc] = await Promise.all([t.get(layoutRef), t.get(historyRef)]);
      tx.assertActive();
      if (!historyDoc.exists) throw new Error(`La version historique #${versionNumber} est introuvable.`);
      const currentData = layoutDoc.data() as StoreLayoutDocument | undefined;
      const currentDraftRev = currentData?.draft?.draftRevision ?? 0;
      if (typeof expectedRevision === "number" && currentDraftRev > 0 && expectedRevision !== currentDraftRev) {
        throw new Error(`Conflit de version (CONFLICT_NEWER_VERSION) lors de la restauration : rév. serveur #${currentDraftRev} vs attendue #${expectedRevision}.`);
      }
      const snapshot = historyDoc.data()?.snapshot as StoreLayoutVersion;
      const nextDraft: StoreLayoutVersion = stripUndefinedDeep({
        versionNumber: snapshot.versionNumber, draftRevision: currentDraftRev + 1,
        sections: snapshot.sections, status: "draft" as const, updatedAt: new Date().toISOString(),
        ...(snapshot.puckData ? { puckData: snapshot.puckData, puckSchemaVersion: snapshot.puckSchemaVersion ?? 3 } : {}),
        changeSummary: `Restauration depuis la version #${versionNumber} par ${sellerId}`,
      });
      assertTotalLayoutDocSize(nextDraft, currentData?.published);
      t.set(layoutRef, { sellerId, draft: nextDraft, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { mergeFields: [...STUDIO_DRAFT_MERGE_FIELDS] });
      return nextDraft;
    });
    invalidatePublicStorefrontCache(sellerId);
    return restoredDraft;
  }
}
