import { Router, Request, Response } from "express";
import { admin, db } from "../../../config/firebase-admin";
import { validateParams } from "../../../middlewares/validation";
import { redactStoreConfigForPublic } from "../../../security/studioCyberSecurity";
import {
  evaluatePaidStudioSubscription,
  isStorePasswordLocked,
  verifyStoreVipAccessToken,
} from "../../../security/storeVipAccessGuard";
import { safeLogger } from "../../../utils/logger";
import { USER_STATUSES } from "../../user/user.status";
import { StorePublicService } from "../services/storePublic.service";
import {
  getPageDraftRef,
  getPageMetaCol,
  getPageMetaRef,
  getPagePublishedRef,
  getStoreSymbolsCol,
  isStudioV4CanonicalPagesEnabled,
} from "../services/storePage.repository";
import { studioV4PublicPageParamSchema } from "../validators/studioV4.schema";
import {
  STUDIO_V4_HOME_PAGE_ID,
  type OlmartPageDraft,
  type OlmartPageMeta,
  type OlmartPagePublished,
  type OlmartSymbolDoc,
} from "../studioPageV4.types";
import type { StoreConfig, StoreCustomPageItem } from "../customPage.types";

const router = Router();

function extractVipToken(req: Request): string | undefined {
  const headerVal = req.headers["x-store-vip-token"];
  if (typeof headerVal === "string" && headerVal.trim()) return headerVal.trim();
  return undefined;
}

async function resolveOptionalCaller(req: Request): Promise<{ uid: string; role?: string } | undefined> {
  const reqUser = (req as unknown as { user?: { uid?: string; role?: string } }).user;
  if (reqUser?.uid) return { uid: reqUser.uid, role: reqUser.role };
  if (req.headers.authorization?.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.slice(7).trim();
      if (!token) return undefined;
      const decoded = await admin.auth().verifyIdToken(token, true);
      return { uid: decoded.uid, role: typeof decoded.role === "string" ? decoded.role : undefined };
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function projectSymbols(docs: FirebaseFirestore.QueryDocumentSnapshot[], isPreviewDraft: boolean) {
  return docs
    .map((d) => d.data() as OlmartSymbolDoc)
    .map((sym) => ({
      id: sym.id,
      revision: sym.revision,
      data: isPreviewDraft ? sym.draftData : sym.publishedData,
    }))
    .filter((sym): sym is { id: OlmartSymbolDoc["id"]; revision: number; data: Record<string, unknown> } =>
      Boolean(sym.data)
    );
}

router.get(
  ["/api/v1/public/stores/:slugOrId/pages/:pageSlug", "/api/v1/public/shops/:slugOrId/pages/:pageSlug"],
  validateParams(studioV4PublicPageParamSchema),
  async (req: Request, res: Response) => {
    const { slugOrId, pageSlug } = req.params;
    try {
      const previewRequested = req.query?.preview === "draft";
      const caller = previewRequested ? await resolveOptionalCaller(req) : undefined;
      const { targetSellerId, canonicalSlug } = await StorePublicService.resolveSellerIdentity(slugOrId);

      const isAuthorizedPreview = Boolean(
        previewRequested &&
          caller?.uid &&
          (caller.uid === targetSellerId || caller.role === "admin" || caller.role === "superadmin")
      );

      const [configDoc, userDoc, paidReqSnap, activeSubSnap] = await Promise.all([
        db.collection("store_configs").doc(targetSellerId).get(),
        db.collection("users").doc(targetSellerId).get(),
        db.collection("subscription_requests").where("sellerId", "==", targetSellerId).where("status", "in", ["payment_confirmed", "granted"]).limit(10).get().catch(() => ({ docs: [] })),
        db.collection("seller_subscriptions").where("sellerId", "==", targetSellerId).where("status", "==", "active").limit(10).get().catch(() => ({ docs: [] })),
      ]);
      if (!userDoc.exists) return res.status(404).json({ success: false, error: "Boutique introuvable" });
      const userData = userDoc.data() || {};
      const role = typeof userData.role === "string" ? userData.role.trim() : "";
      const status = typeof userData.status === "string" ? userData.status.trim().toLowerCase() : "";
      if (role !== "seller" || status !== USER_STATUSES.ACTIVE) {
        return res.status(404).json({ success: false, error: "Boutique non disponible" });
      }

      const rawStoreConfig = (configDoc.exists ? configDoc.data() : {}) as StoreConfig;
      const safeConfig = redactStoreConfigForPublic(rawStoreConfig);
      const hasPaidStudioSubscription = evaluatePaidStudioSubscription(userData, [
        ...paidReqSnap.docs.map((d) => d.data() || {}),
        ...activeSubSnap.docs.map((d) => d.data() || {}),
      ]);

      const vipToken = extractVipToken(req);
      if (isStorePasswordLocked(rawStoreConfig) && !verifyStoreVipAccessToken(vipToken, targetSellerId, rawStoreConfig)) {
        return res.json({
          success: true,
          data: {
            sellerId: targetSellerId, canonicalSlug: canonicalSlug || safeConfig.shopSlug,
            isVipLocked: true, hasPaidStudioSubscription, isPreviewDraft: false, source: "v4",
            page: null, symbols: [], storeConfig: { ...safeConfig, customPages: [] },
          },
        });
      }

      if (isStudioV4CanonicalPagesEnabled()) {
        const metaDoc =
          pageSlug === STUDIO_V4_HOME_PAGE_ID
            ? await getPageMetaRef(targetSellerId, STUDIO_V4_HOME_PAGE_ID).get()
            : (await getPageMetaCol(targetSellerId).where("slug", "==", pageSlug).limit(1).get()).docs[0];

        if (metaDoc?.exists) {
          const meta = metaDoc.data() as OlmartPageMeta;
          if (!isAuthorizedPreview && (meta.status !== "published" || !hasPaidStudioSubscription)) {
            return res.status(404).json({ success: false, error: "Page introuvable ou non publiée." });
          }
          const [contentDoc, symbolsSnap] = await Promise.all([
            isAuthorizedPreview
              ? getPageDraftRef(targetSellerId, meta.id).get()
              : getPagePublishedRef(targetSellerId, meta.id).get(),
            getStoreSymbolsCol(targetSellerId).limit(20).get().catch(() => ({ docs: [] })),
          ]);
          const puckDoc = contentDoc.exists ? (contentDoc.data() as OlmartPageDraft | OlmartPagePublished) : null;
          if (!puckDoc) return res.status(404).json({ success: false, error: "Contenu de page introuvable." });
          const responseMeta = isAuthorizedPreview
            ? meta
            : {
                id: meta.id,
                slug: meta.slug,
                title: meta.title,
                kind: meta.kind,
                status: meta.status,
                ...(meta.seo ? { seo: meta.seo } : {}),
                publishedVersion: meta.publishedVersion,
                ...(meta.publishedAt ? { publishedAt: meta.publishedAt } : {}),
                hasContent: meta.hasContent,
              };
          return res.json({
            success: true,
            data: {
              sellerId: targetSellerId, canonicalSlug: canonicalSlug || safeConfig.shopSlug,
              isVipLocked: false, hasPaidStudioSubscription, isPreviewDraft: isAuthorizedPreview, source: "v4",
              page: { meta: responseMeta, puckData: puckDoc.puckData, schemaVersion: puckDoc.schemaVersion },
              symbols: projectSymbols(symbolsSnap.docs as FirebaseFirestore.QueryDocumentSnapshot[], isAuthorizedPreview),
              storeConfig: safeConfig,
            },
          });
        }
      }

      // Legacy fallback: serve from store_configs.customPages or store_layouts
      if (pageSlug === STUDIO_V4_HOME_PAGE_ID) {
        const legacy = await StorePublicService.resolveAndGetStorefront(slugOrId, vipToken, {
          previewDraft: isAuthorizedPreview, caller,
        });
        return res.json({
          success: true,
          data: {
            sellerId: targetSellerId, canonicalSlug: legacy.canonicalSlug,
            isVipLocked: Boolean(legacy.isVipLocked), hasPaidStudioSubscription: legacy.hasPaidStudioSubscription,
            isPreviewDraft: isAuthorizedPreview, source: "legacy",
            page: legacy.publishedLayout ? { slug: "home", title: safeConfig.shopName, puckData: legacy.publishedLayout.puckData ?? null, sections: legacy.publishedLayout.sections } : null,
            symbols: [], storeConfig: legacy.storeConfig,
          },
        });
      }

      const customPages = Array.isArray(rawStoreConfig.customPages) ? (rawStoreConfig.customPages as StoreCustomPageItem[]) : [];
      const legacyPage = customPages.find((p) => p.slug === pageSlug);
      if (!legacyPage || (!isAuthorizedPreview && (legacyPage.isPublished !== true || !hasPaidStudioSubscription))) {
        return res.status(404).json({ success: false, error: "Page introuvable." });
      }
      return res.json({
        success: true,
        data: {
          sellerId: targetSellerId, canonicalSlug: canonicalSlug || safeConfig.shopSlug,
          isVipLocked: false, hasPaidStudioSubscription, isPreviewDraft: isAuthorizedPreview, source: "legacy",
          page: legacyPage, symbols: [], storeConfig: safeConfig,
        },
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Erreur interne";
      if (msg === "Boutique introuvable" || msg === "Boutique non disponible") {
        return res.status(404).json({ success: false, error: msg });
      }
      safeLogger.error("[StorePublicPageV4] Failed to resolve page", { slugOrId, pageSlug, error: msg });
      return res.status(500).json({ success: false, error: "Erreur lors du chargement de la page boutique." });
    }
  }
);

export default router;
