import { describe, expect, it, vi } from "vitest";
import {
  extractPuckReferencedProductIds,
  hasPublishableLayoutContent,
  hasPuckDataContent,
  pruneLayoutHistory,
} from "../../domains/seller/services/storeLayout.helpers";
import { validateAndSanitizePuckLayout } from "../../security/puckLayoutValidator";
import { evaluatePublishReadiness } from "../../pages/Seller/StoreBuilder/utils/publishReadinessChecks";
import { buildStoreQualityReport } from "../../pages/Seller/StoreBuilder/utils/storeQualityAuditor";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { PROTECTED_COLLECTIONS } from "../../domains/admin/services/firebaseCleanup.service";
import type { SellerStoreConfig, StoreLayoutVersion } from "../../domains/seller/customPage.types";
import type { Product } from "../../domains/product/product.types";

const SAMPLE_PUCK_DOC = {
  root: { props: { title: "Accueil Puck V4", schemaVersion: 3 } },
  content: [
    {
      type: "ColumnsGrid",
      props: {
        id: "grid_1",
        columnOne: [
          { type: "AtomHeading", props: { id: "h1", text: "Atelier" } },
          { type: "AtomImage", props: { id: "img1", imageUrl: "https://images.unsplash.com/photo-1?w=800" } },
        ],
        columnTwo: [
          { type: "ProductGridBlock", props: { id: "pg_1", productIds: ["prod_a", "prod_b"] } },
          { type: "FeaturedCategoriesBlock", props: { id: "fc_1" } },
          { type: "AtomWilayaFinder", props: { id: "wf_1" } },
        ],
      },
    },
  ],
};

const BASE_CONFIG: SellerStoreConfig = {
  sellerId: "seller_v4",
  shopName: "Atelier Alger",
  shopSlug: "atelier-alger",
  wilaya: "Alger",
  theme: DEFAULT_MODERN_THEME,
  seo: { metaTitle: "Atelier Alger — Mode & Création", metaDescription: "Boutique officielle Atelier Alger avec livraison 69 wilayas." },
  customPages: [
    {
      id: "cp_puck",
      title: "Guide des Tailles",
      slug: "guide-des-tailles",
      isPublished: true,
      sectionIds: [],
      puckData: { root: { props: { title: "Guide", schemaVersion: 3 } }, content: [{ type: "RichEditorialText", props: { id: "rt_1", body: "<p>Guide</p>" } }] },
      updatedAt: "2027-01-01T10:00:00.000Z",
    },
  ],
  updatedAt: "2027-01-01T10:00:00.000Z",
};

const ACTIVE_PRODUCT: Product = {
  id: "prod_a",
  name: "Veste Lin",
  price: 9500,
  stock: 5,
  sellerId: "seller_v4",
  status: "active",
  category: "Vestes",
  image: "https://images.unsplash.com/photo-2?w=600",
} as Product;

describe("Studio Olmart V4 — Phase 0 (Puck-only, Sécurité, Zones & Purge)", () => {
  it("reconnaît un agencement Puck pur (sections: []) comme publiable", () => {
    expect(hasPuckDataContent(SAMPLE_PUCK_DOC)).toBe(true);
    expect(hasPuckDataContent({ root: { props: {} }, content: [] })).toBe(false);
    const puckOnlyLayout: StoreLayoutVersion = {
      versionNumber: 1,
      status: "draft",
      sections: [],
      puckData: SAMPLE_PUCK_DOC,
      updatedAt: "2027-01-01T10:00:00.000Z",
    };
    expect(hasPublishableLayoutContent(puckOnlyLayout)).toBe(true);
    expect(hasPublishableLayoutContent({ ...puckOnlyLayout, puckData: { root: { props: {} }, content: [] } })).toBe(false);
  });

  it("extrait tous les productIds imbriqués dans content, zones et slots pour les contrôles IDOR", () => {
    const ids = extractPuckReferencedProductIds({
      ...SAMPLE_PUCK_DOC,
      zones: {
        "legacy:slot": [
          { type: "LookbookHotspotsBlock", props: { id: "lb_1", hotspots: [{ productId: "prod_hotspot" }] } },
          { type: "HeroBannerBlock", props: { id: "hero_1", targetProductId: "prod_target", featuredProductId: "prod_feat" } },
        ],
      },
    });
    expect(ids).toEqual(expect.arrayContaining(["prod_a", "prod_b", "prod_hotspot", "prod_target", "prod_feat"]));
  });

  it("valide et conserve les zones Puck héritées tout en neutralisant les clés interdites", () => {
    const res = validateAndSanitizePuckLayout({
      root: { props: { title: "Legacy", schemaVersion: 3 } },
      content: [{ type: "SpacerBlock", props: { id: "sp_1" } }],
      zones: {
        "sec_1:children": [{ type: "AtomHeading", props: { id: "hd_1", text: "Bonjour" } }],
        "empty:zone": [],
      },
    });
    expect(res.puckData.zones?.["sec_1:children"]?.[0]?.type).toBe("AtomHeading");
    expect(res.puckData.zones?.["empty:zone"]).toBeUndefined();
    expect(res.nodeCount).toBe(2);
  });

  it("rejette une zone Puck dépassant 60 entrées ou contenant un composant non autorisé", () => {
    const manyZones: Record<string, unknown[]> = {};
    for (let i = 0; i < 61; i += 1) manyZones[`z_${i}`] = [];
    expect(() =>
      validateAndSanitizePuckLayout({ root: { props: {} }, content: [], zones: manyZones })
    ).toThrow(/60/);
    expect(() =>
      validateAndSanitizePuckLayout({
        root: { props: {} },
        content: [],
        zones: { "z:1": [{ type: "EvilScriptWidget", props: { id: "bad" } }] },
      })
    ).toThrow(/non autorisé/);
  });

  it("débloque evaluatePublishReadiness sur une boutique et page perso Puck pures, et bloque une page vide", () => {
    const puckOnlyReady = evaluatePublishReadiness({
      storeConfig: BASE_CONFIG,
      sections: [],
      puckData: SAMPLE_PUCK_DOC,
      products: [ACTIVE_PRODUCT],
      catalogStatus: "loaded",
    });
    expect(puckOnlyReady.canPublish).toBe(true);
    expect(puckOnlyReady.blockers.map((b) => b.id)).not.toContain("no-visible-sections");
    expect(puckOnlyReady.warnings.map((w) => w.id)).not.toContain("empty-custom-pages");

    const trulyEmpty = evaluatePublishReadiness({
      storeConfig: BASE_CONFIG,
      sections: [],
      puckData: { root: { props: {} }, content: [] },
      products: [ACTIVE_PRODUCT],
    });
    expect(trulyEmpty.canPublish).toBe(false);
    expect(trulyEmpty.blockers.map((b) => b.id)).toContain("no-visible-sections");
  });

  it("évalue correctement l'architecture et les pages perso Puck pures dans buildStoreQualityReport", () => {
    const report = buildStoreQualityReport({
      sections: [],
      puckData: SAMPLE_PUCK_DOC,
      theme: DEFAULT_MODERN_THEME,
      products: [ACTIVE_PRODUCT],
      storeConfig: BASE_CONFIG,
      shopName: BASE_CONFIG.shopName,
      shopSlug: BASE_CONFIG.shopSlug,
    });
    const archCheck = report.checks.find((c) => c.id === "architecture");
    const mobileCheck = report.checks.find((c) => c.id === "mobile");
    expect(archCheck?.status).toBe("pass");
    expect(mobileCheck?.status).not.toBe("fail");
  });

  it("protège store_layout_drafts dans PROTECTED_COLLECTIONS", () => {
    expect(PROTECTED_COLLECTIONS).toContain("store_layout_drafts");
  });

  it("purge les snapshots d'historique excédant la rétention maximale", async () => {
    const mockDocs = Array.from({ length: 13 }, (_, idx) => ({
      id: String(13 - idx),
      ref: { path: `store_layouts/s1/history/${13 - idx}` },
    }));
    const deleteSpy = vi.fn();
    const commitSpy = vi.fn().mockResolvedValue(undefined);
    const { db } = await import("../../config/firebase-admin");
    const batchSpy = vi.spyOn(db, "batch").mockReturnValue({
      delete: deleteSpy,
      commit: commitSpy,
    } as unknown as FirebaseFirestore.WriteBatch);

    const fakeLayoutRef = {
      path: "store_layouts/s1",
      collection: () => ({
        orderBy: () => ({
          limit: () => ({
            get: async () => ({ docs: mockDocs }),
          }),
        }),
      }),
    } as unknown as FirebaseFirestore.DocumentReference;

    const deletedCount = await pruneLayoutHistory(fakeLayoutRef, 10);
    expect(deletedCount).toBe(3);
    expect(deleteSpy).toHaveBeenCalledTimes(3);
    expect(commitSpy).toHaveBeenCalledTimes(1);
    batchSpy.mockRestore();
  });
});
