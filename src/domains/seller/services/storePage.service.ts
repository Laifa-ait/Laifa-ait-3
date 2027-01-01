import { randomUUID } from "node:crypto";
import { db } from "../../../config/firebase-admin";
import { runStudioTransaction, STUDIO_OWNERSHIP_DEADLINE_MS, STUDIO_TX_DEADLINE_MS } from "./storeLayout.tx";
import { stripUndefinedDeep } from "./legacyStore.adapter";
import { withFirestoreDeadline } from "../../../utils/firestoreDeadline";
import { migratePuckV3ToV4 } from "../../../pages/Seller/StoreBuilder/engine/puckSchemaV4";
import { invalidatePublicStorefrontCache } from "./storePublic.service";
import { StoreLayoutService } from "./storeLayout.service";
import { extractPuckReferencedProductIds } from "./storeLayout.helpers";
import {
  assertCustomPageQuota, assertExpectedRevisionStrict, buildPublishArtifacts,
  buildSanitizedV4Doc, buildUpdatedDraftPair, countCanonicalNodes, resolveCanonicalPageId,
} from "./storePage.helpers";
import {
  OLMART_PUCK_SCHEMA_VERSION_V4, STUDIO_V4_CHECKPOINT_RETENTION, STUDIO_V4_HOME_PAGE_ID,
  STUDIO_V4_MAX_CUSTOM_PAGES, STUDIO_V4_PUBLISH_HISTORY_RETENTION,
  type OlmartPageDraft, type OlmartPageHistoryEntry, type OlmartPageMeta,
  type OlmartPagePublished, type OlmartPageSeo, type StudioV4BootstrapResponse, type StudioV4PageBundle,
} from "../studioPageV4.types";
import {
  getPageDraftRef, getPageHistoryCol, getPageHistoryRef, getPageMetaCol, getPageMetaRef,
  getPagePublishedRef, getStoreMediaCol, getStoreSymbolsCol, isStudioV4CanonicalPagesEnabled, prunePageHistoryByKind,
} from "./storePage.repository";

export class StorePageService {
  static async bootstrapStudioV4(sellerId: string): Promise<StudioV4BootstrapResponse> {
    const mediaCol = getStoreMediaCol(sellerId);
    const mediaCountPromise: Promise<number> =
      typeof (mediaCol as { count?: unknown }).count === "function"
        ? mediaCol.count().get().then((snap) => snap.data().count)
        : mediaCol.limit(500).get().then((snap) => snap.docs.length);
    const [configDoc, pagesSnap, symbolsSnap, mediaCount] = await withFirestoreDeadline(
      Promise.all([
        db.collection("store_configs").doc(sellerId).get(),
        getPageMetaCol(sellerId).orderBy("updatedAt", "desc").limit(STUDIO_V4_MAX_CUSTOM_PAGES + 10).get(),
        getStoreSymbolsCol(sellerId).limit(20).get(),
        mediaCountPromise,
      ]),
      STUDIO_TX_DEADLINE_MS,
      "studioV4.bootstrap"
    );
    return {
      storeConfig: configDoc.exists ? ((configDoc.data() || {}) as Record<string, unknown>) : {},
      pages: pagesSnap.docs.map((d) => d.data() as OlmartPageMeta),
      symbols: symbolsSnap.docs.map((d) => d.data() as StudioV4BootstrapResponse["symbols"][number]),
      mediaCount,
      canonicalPagesEnabled: isStudioV4CanonicalPagesEnabled(),
    };
  }

  static async listPages(sellerId: string): Promise<OlmartPageMeta[]> {
    const snap = await withFirestoreDeadline(
      getPageMetaCol(sellerId).orderBy("updatedAt", "desc").limit(STUDIO_V4_MAX_CUSTOM_PAGES + 10).get(),
      STUDIO_TX_DEADLINE_MS,
      "studioV4.listPages"
    );
    return snap.docs.map((d) => d.data() as OlmartPageMeta);
  }

  static async getPageBundle(sellerId: string, pageId: string): Promise<StudioV4PageBundle> {
    const [metaDoc, draftDoc, pubDoc, historySnap] = await withFirestoreDeadline(
      Promise.all([
        getPageMetaRef(sellerId, pageId).get(),
        getPageDraftRef(sellerId, pageId).get(),
        getPagePublishedRef(sellerId, pageId).get(),
        getPageHistoryCol(sellerId, pageId).where("pageId", "==", pageId).orderBy("createdAt", "desc")
          .limit(STUDIO_V4_PUBLISH_HISTORY_RETENTION + STUDIO_V4_CHECKPOINT_RETENTION).get(),
      ]),
      STUDIO_TX_DEADLINE_MS,
      "studioV4.getPageBundle"
    );
    if (!metaDoc.exists) throw new Error(`Page '${pageId}' introuvable.`);
    return {
      meta: metaDoc.data() as OlmartPageMeta,
      draft: draftDoc.exists ? (draftDoc.data() as OlmartPageDraft) : null,
      published: pubDoc.exists ? (pubDoc.data() as OlmartPagePublished) : null,
      history: historySnap.docs.map((d) => d.data() as OlmartPageHistoryEntry),
    };
  }

  static async createPage(
    sellerId: string,
    input: { title: string; slug: string; kind?: "custom" | "system"; seo?: OlmartPageSeo; puckData?: unknown }
  ): Promise<StudioV4PageBundle> {
    const cleanSlug = input.slug.trim().toLowerCase();
    const pageId = resolveCanonicalPageId(cleanSlug);
    const initial = buildSanitizedV4Doc(
      input.puckData ?? { root: { props: { title: input.title, pageSlug: cleanSlug, schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4 } }, content: [] }
    );
    await withFirestoreDeadline(
      StoreLayoutService.verifyProductOwnership(sellerId, [], undefined, initial.productIds),
      STUDIO_OWNERSHIP_DEADLINE_MS,
      "studioV4.createOwnership"
    );
    const now = new Date().toISOString();
    return await runStudioTransaction("studioV4.createPage", sellerId, async (t) => {
      const existingSnap = await t.get(getPageMetaCol(sellerId).limit(STUDIO_V4_MAX_CUSTOM_PAGES + 10));
      assertCustomPageQuota(existingSnap.docs.map((d) => d.data() as OlmartPageMeta), cleanSlug);
      const meta: OlmartPageMeta = stripUndefinedDeep({
        id: pageId, sellerId, slug: cleanSlug, title: input.title.trim(),
        kind: cleanSlug === STUDIO_V4_HOME_PAGE_ID ? "home" : (input.kind ?? "custom"),
        status: "draft", ...(input.seo ? { seo: input.seo } : {}),
        draftRevision: 1, publishedVersion: 0,
        hasContent: initial.doc.content.length > 0, nodeCount: initial.nodeCount,
        createdAt: now, updatedAt: now,
      });
      const draft: OlmartPageDraft = {
        pageId, sellerId, schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4,
        draftRevision: 1, puckData: initial.doc, updatedAt: now, updatedBy: sellerId,
      };
      t.set(getPageMetaRef(sellerId, pageId), meta);
      t.set(getPageDraftRef(sellerId, pageId), draft);
      return { meta, draft, published: null, history: [] };
    });
  }

  static async savePageDraft(
    sellerId: string, pageId: string, rawPuckData: unknown, expectedRevision: number, forceOverwrite = false
  ): Promise<{ meta: OlmartPageMeta; draft: OlmartPageDraft }> {
    const clean = buildSanitizedV4Doc(rawPuckData);
    await withFirestoreDeadline(
      StoreLayoutService.verifyProductOwnership(sellerId, [], undefined, clean.productIds),
      STUDIO_OWNERSHIP_DEADLINE_MS,
      "studioV4.draftOwnership"
    );
    const now = new Date().toISOString();
    return await runStudioTransaction("studioV4.saveDraft", sellerId, async (t) => {
      const [metaDoc, draftDoc] = await Promise.all([t.get(getPageMetaRef(sellerId, pageId)), t.get(getPageDraftRef(sellerId, pageId))]);
      if (!metaDoc.exists) throw new Error(`Page '${pageId}' introuvable.`);
      const meta = metaDoc.data() as OlmartPageMeta;
      const currentRev = draftDoc.exists ? ((draftDoc.data() as OlmartPageDraft).draftRevision ?? meta.draftRevision) : meta.draftRevision;
      if (!forceOverwrite) assertExpectedRevisionStrict(currentRev, expectedRevision, "la sauvegarde brouillon");
      const pair = buildUpdatedDraftPair(meta, pageId, sellerId, clean.doc, clean.nodeCount, currentRev, now);
      t.set(getPageDraftRef(sellerId, pageId), pair.draft);
      t.set(getPageMetaRef(sellerId, pageId), pair.meta);
      return pair;
    });
  }

  static async saveCheckpoint(sellerId: string, pageId: string, expectedRevision: number, label?: string): Promise<OlmartPageHistoryEntry> {
    const now = new Date().toISOString();
    const historyId = `chk_${pageId}_${Date.now()}_${randomUUID().slice(0, 8)}`;
    const entry = await runStudioTransaction("studioV4.checkpoint", sellerId, async (t) => {
      const [metaDoc, draftDoc] = await Promise.all([t.get(getPageMetaRef(sellerId, pageId)), t.get(getPageDraftRef(sellerId, pageId))]);
      if (!metaDoc.exists || !draftDoc.exists) throw new Error(`Page '${pageId}' introuvable.`);
      const meta = metaDoc.data() as OlmartPageMeta;
      const draft = draftDoc.data() as OlmartPageDraft;
      assertExpectedRevisionStrict(draft.draftRevision, expectedRevision, "le point de sauvegarde");
      const nextEntry: OlmartPageHistoryEntry = {
        historyId, pageId, sellerId, kind: "checkpoint", schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4,
        versionNumber: meta.publishedVersion, label: label?.trim() || `Checkpoint rév. #${draft.draftRevision}`,
        puckData: draft.puckData, createdAt: now, createdBy: sellerId,
      };
      t.set(getPageHistoryRef(sellerId, historyId), nextEntry);
      return nextEntry;
    });
    await prunePageHistoryByKind(sellerId, pageId, "checkpoint", STUDIO_V4_CHECKPOINT_RETENTION);
    return entry;
  }

  static async publishPage(
    sellerId: string, pageId: string, expectedRevision: number, changeSummary?: string
  ): Promise<{ meta: OlmartPageMeta; published: OlmartPagePublished; historyEntry: OlmartPageHistoryEntry }> {
    const preDraft = await withFirestoreDeadline(getPageDraftRef(sellerId, pageId).get(), 6_000, "studioV4.publishPreRead");
    if (!preDraft.exists) throw new Error(`Page '${pageId}' introuvable.`);
    const preData = preDraft.data() as OlmartPageDraft;
    if (!preData.puckData?.content?.length) throw new Error("La page est vide. Ajoutez au moins un bloc avant de publier.");
    await withFirestoreDeadline(
      StoreLayoutService.verifyProductOwnership(sellerId, [], undefined, extractPuckReferencedProductIds(preData.puckData)),
      STUDIO_OWNERSHIP_DEADLINE_MS,
      "studioV4.publishOwnership"
    );
    const now = new Date().toISOString();
    const out = await runStudioTransaction("studioV4.publish", sellerId, async (t) => {
      const [metaDoc, draftDoc] = await Promise.all([t.get(getPageMetaRef(sellerId, pageId)), t.get(getPageDraftRef(sellerId, pageId))]);
      if (!metaDoc.exists || !draftDoc.exists) throw new Error(`Page '${pageId}' introuvable.`);
      const meta = metaDoc.data() as OlmartPageMeta;
      const draft = draftDoc.data() as OlmartPageDraft;
      assertExpectedRevisionStrict(draft.draftRevision, expectedRevision, "la publication");
      // Prevent TOCTOU bypass if draft changed between ownership pre-check and transaction commit
      if (draft.draftRevision !== preData.draftRevision) {
        throw new Error(
          `Conflit de révision (CONFLICT_NEWER_VERSION) lors de la publication : rév. serveur #${draft.draftRevision} vs pré-vérifiée #${preData.draftRevision}.`
        );
      }
      if (!draft.puckData?.content?.length) throw new Error("La page est vide. Ajoutez au moins un bloc avant de publier.");
      const { nextVersion, published, historyEntry, historyId } = buildPublishArtifacts(meta, draft.puckData, sellerId, now, changeSummary);
      const nextMeta: OlmartPageMeta = { ...meta, status: "published", publishedVersion: nextVersion, publishedAt: now, updatedAt: now };
      t.set(getPagePublishedRef(sellerId, pageId), published);
      t.set(getPageHistoryRef(sellerId, historyId), historyEntry);
      t.set(getPageMetaRef(sellerId, pageId), nextMeta);
      return { meta: nextMeta, published, historyEntry };
    });
    await prunePageHistoryByKind(sellerId, pageId, "publish", STUDIO_V4_PUBLISH_HISTORY_RETENTION);
    invalidatePublicStorefrontCache(sellerId);
    return out;
  }

  static async rollbackPage(
    sellerId: string, pageId: string, historyId: string, expectedRevision: number
  ): Promise<{ meta: OlmartPageMeta; draft: OlmartPageDraft }> {
    const preHist = await withFirestoreDeadline(getPageHistoryRef(sellerId, historyId).get(), 6_000, "studioV4.rollbackPreRead");
    if (!preHist.exists) throw new Error(`Version historique '${historyId}' introuvable.`);
    const preEntry = preHist.data() as OlmartPageHistoryEntry;
    if (preEntry.pageId !== pageId || preEntry.sellerId !== sellerId) throw new Error("Violation d'accès : snapshot historique invalide.");
    await withFirestoreDeadline(
      StoreLayoutService.verifyProductOwnership(sellerId, [], undefined, extractPuckReferencedProductIds(preEntry.puckData)),
      STUDIO_OWNERSHIP_DEADLINE_MS,
      "studioV4.rollbackOwnership"
    );
    const now = new Date().toISOString();
    return await runStudioTransaction("studioV4.rollback", sellerId, async (t) => {
      const [metaDoc, draftDoc, histDoc] = await Promise.all([
        t.get(getPageMetaRef(sellerId, pageId)), t.get(getPageDraftRef(sellerId, pageId)), t.get(getPageHistoryRef(sellerId, historyId)),
      ]);
      if (!metaDoc.exists || !histDoc.exists) throw new Error("Page ou historique introuvable.");
      const meta = metaDoc.data() as OlmartPageMeta;
      const entry = histDoc.data() as OlmartPageHistoryEntry;
      if (entry.pageId !== pageId || entry.sellerId !== sellerId || !entry.puckData) throw new Error("Violation d'accès : snapshot historique invalide.");
      const currentRev = draftDoc.exists ? (draftDoc.data() as OlmartPageDraft).draftRevision : meta.draftRevision;
      assertExpectedRevisionStrict(currentRev, expectedRevision, "la restauration");
      const migrated = migratePuckV3ToV4(entry.puckData);
      const pair = buildUpdatedDraftPair(meta, pageId, sellerId, migrated, countCanonicalNodes(migrated), currentRev, now);
      t.set(getPageDraftRef(sellerId, pageId), pair.draft);
      t.set(getPageMetaRef(sellerId, pageId), pair.meta);
      return pair;
    });
  }
}
