import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const { memDb, ownershipMock, mockFirestore } = vi.hoisted(() => {
  const store: Map<string, Record<string, unknown>> = new Map();
  const ownership = vi.fn<(...args: unknown[]) => Promise<void>>(async () => {});

  const makeSnap = (docPath: string) => {
    const data = store.get(docPath);
    return {
      id: docPath.split("/").pop() || "",
      ref: makeDocRef(docPath),
      exists: data !== undefined,
      data: () => (data ? structuredClone(data) : undefined),
    };
  };

  const makeQuery = (colPath: string, filters: Array<[string, string, unknown]> = [], sort?: [string, "asc" | "desc"], max?: number, afterId?: string) => ({
    path: colPath,
    where: (field: string, op: string, val: unknown) => makeQuery(colPath, [...filters, [field, op, val]], sort, max, afterId),
    orderBy: (field: string, dir: "asc" | "desc" = "asc") => makeQuery(colPath, filters, [field, dir], max, afterId),
    limit: (n: number) => makeQuery(colPath, filters, sort, n, afterId),
    startAfter: (snap: { id: string }) => makeQuery(colPath, filters, sort, max, snap.id),
    get: async () => {
      const prefix = `${colPath}/`;
      let entries = Array.from(store.entries()).filter(([k]) => {
        if (!k.startsWith(prefix)) return false;
        const rest = k.slice(prefix.length);
        return rest.length > 0 && !rest.includes("/");
      });
      entries = entries.filter(([, v]) => filters.every(([f, op, val]) => op === "==" && v[f] === val));
      if (sort) {
        const [f, dir] = sort;
        entries.sort((a, b) => {
          const av = String(a[1][f] ?? "");
          const bv = String(b[1][f] ?? "");
          return dir === "desc" ? bv.localeCompare(av) : av.localeCompare(bv);
        });
      }
      if (afterId) {
        const idx = entries.findIndex(([k]) => k.endsWith(`/${afterId}`));
        if (idx >= 0) entries = entries.slice(idx + 1);
      }
      if (typeof max === "number") entries = entries.slice(0, max);
      const docs = entries.map(([k]) => makeSnap(k));
      return { empty: docs.length === 0, docs };
    },
  });

  const makeDocRef = (docPath: string) => ({
    id: docPath.split("/").pop() || "",
    path: docPath,
    collection: (sub: string) => makeColRef(`${docPath}/${sub}`),
    get: async () => makeSnap(docPath),
  });

  const makeColRef = (colPath: string) => ({
    ...makeQuery(colPath),
    doc: (id: string) => makeDocRef(`${colPath}/${id}`),
  });

  const firestore = {
    collection: (name: string) => makeColRef(name),
    batch: () => {
      const ops: Array<() => void> = [];
      return {
        delete: (ref: { path: string }) => ops.push(() => store.delete(ref.path)),
        commit: async () => ops.forEach((fn) => fn()),
      };
    },
    runTransaction: async <T>(fn: (t: unknown) => Promise<T>) => {
      const staged: Array<() => void> = [];
      const tx = {
        get: async (target: { get: () => Promise<unknown> }) => target.get(),
        set: (ref: { path: string }, data: Record<string, unknown>) => staged.push(() => store.set(ref.path, structuredClone(data))),
        delete: (ref: { path: string }) => staged.push(() => store.delete(ref.path)),
      };
      const res = await fn(tx);
      staged.forEach((op) => op());
      return res;
    },
  };

  return { memDb: store, ownershipMock: ownership, mockFirestore: firestore };
});

vi.mock("../../config/firebase-admin", () => ({
  db: mockFirestore,
  admin: { firestore: { FieldPath: { documentId: () => "__name__" } } },
}));
vi.mock("../../domains/seller/services/storeLayout.service", () => ({
  StoreLayoutService: { verifyProductOwnership: (...args: unknown[]) => ownershipMock(...args) },
}));
vi.mock("../../domains/seller/services/storePublic.service", () => ({
  invalidatePublicStorefrontCache: vi.fn(),
}));

import { migratePuckV3ToV4 } from "../../pages/Seller/StoreBuilder/engine/puckSchemaV4";
import { SLOT_PROP_KEYS } from "../../pages/Seller/StoreBuilder/engine/puckSlotConstants";
import {
  studioV4MediaQuerySchema, studioV4RegisterMediaSchema,
  studioV4SaveDraftSchema, studioV4SaveSymbolSchema,
} from "../../domains/seller/validators/studioV4.schema";
import { StorePageService } from "../../domains/seller/services/storePage.service";
import { StoreSymbolService } from "../../domains/seller/services/storeSymbol.service";
import { StoreMediaService } from "../../domains/seller/services/storeMedia.service";
import { sendStudioV4Error } from "../../domains/seller/controllers/studioV4Error";
import { PROTECTED_COLLECTIONS } from "../../domains/admin/services/firebaseCleanup.service";

const makeValidRes = () => {
  const res = { statusCode: 200, body: undefined as unknown, status(code: number) { this.statusCode = code; return this; }, json(payload: unknown) { this.body = payload; return this; } };
  return res;
};

describe("Studio Olmart V4 — Phase 1 (Schéma canonique, CRUD ACID, Symboles, Médias & Index)", () => {
  beforeEach(() => {
    memDb.clear();
    ownershipMock.mockReset();
    ownershipMock.mockResolvedValue(undefined);
  });

  it("migre Puck V3 (zones) vers V4 strict (Slots uniquement, sauvetage orphelins, idempotent)", () => {
    const legacyV3 = {
      root: { props: { title: "Boutique", schemaVersion: 3, pageSlug: "home" } },
      content: [{ type: "ColumnsGrid", props: { id: "grid_1" } }],
      zones: {
        "grid_1:columnOne": [{ type: "AtomHeading", props: { id: "h_1", text: "Bienvenue" } }],
        "root:default-zone": [{ type: "AtomDivider", props: { id: "div_1" } }],
        "lost_container:children": [{ type: "AtomButton", props: { id: "btn_1", label: "Voir" } }],
      },
    };
    const v4 = migratePuckV3ToV4(legacyV3);
    expect(v4.root.props.schemaVersion).toBe(4);
    expect("zones" in (v4 as unknown as Record<string, unknown>)).toBe(false);
    expect(SLOT_PROP_KEYS).toContain("columnOne");
    expect((v4.content[0].props.columnOne as Array<{ type: string }>)[0].type).toBe("AtomHeading");
    expect(v4.content.some((n) => n.type === "AtomDivider")).toBe(true);
    const rescued = v4.content.find((n) => n.type === "SectionContainer" && n.props.id === "migrated_orphan_zone_container");
    expect(rescued).toBeDefined();
    expect(migratePuckV3ToV4(v4)).toEqual(v4);
  });

  it("impose expectedRevision strict, limite symbole 30 Ko et URL HTTPS média dans Zod", () => {
    expect(studioV4SaveDraftSchema.safeParse({ puckData: { root: { props: {} }, content: [] } }).success).toBe(false);
    expect(studioV4SaveDraftSchema.safeParse({ puckData: { root: { props: {} }, content: [] }, expectedRevision: -1 }).success).toBe(false);
    expect(studioV4SaveDraftSchema.safeParse({ puckData: { root: { props: {} }, content: [] }, expectedRevision: 1.5 }).success).toBe(false);
    expect(studioV4SaveDraftSchema.safeParse({ puckData: { root: { props: {} }, content: [] }, expectedRevision: 0 }).success).toBe(true);
    expect(studioV4SaveSymbolSchema.safeParse({ data: { big: "x".repeat(31_000) }, expectedRevision: 0 }).success).toBe(false);
    const sha = "a".repeat(64);
    expect(studioV4RegisterMediaSchema.safeParse({ url: "data:image/png;base64,AAAA", name: "x.png", mimeType: "image/png", type: "image", folder: "images", bytes: 100, sha256: sha }).success).toBe(false);
    expect(studioV4RegisterMediaSchema.safeParse({ url: "https://storage.googleapis.com/olmart/a.webp", name: "a.webp", mimeType: "image/webp", type: "image", folder: "images", bytes: 2048, sha256: sha }).success).toBe(true);
    expect(studioV4MediaQuerySchema.safeParse({ limit: "99" }).success).toBe(false);
    expect(studioV4MediaQuerySchema.parse({ limit: "25" }).limit).toBe(25);
  });

  it("crée 20 pages riches sans toucher store_configs et refuse les doublons de slug", async () => {
    await StorePageService.createPage("s1", { title: "Accueil", slug: "home" });
    for (let i = 1; i <= 19; i++) {
      await StorePageService.createPage("s1", { title: `Page ${i}`, slug: `promo-${i}` });
    }
    const pages = await StorePageService.listPages("s1");
    expect(pages).toHaveLength(20);
    expect(memDb.has("store_configs/s1")).toBe(false);
    await expect(StorePageService.createPage("s1", { title: "Dup", slug: "promo-1" })).rejects.toThrow("déjà utilisé");
  });

  it("applique expectedRevision, IDOR produit, publication versionnée et rollback anti cross-tenant", async () => {
    const created = await StorePageService.createPage("s1", {
      title: "Accueil", slug: "home",
      puckData: { root: { props: { schemaVersion: 4 } }, content: [{ type: "ProductGridBlock", props: { id: "pg1", productIds: ["p_own"] } }] },
    });
    expect(created.draft?.draftRevision).toBe(1);
    await expect(StorePageService.savePageDraft("s1", "home", { root: { props: {} }, content: [] }, undefined as unknown as number)).rejects.toThrow("REVISION_REQUIRED");
    await expect(StorePageService.savePageDraft("s1", "home", { root: { props: {} }, content: [] }, 0)).rejects.toThrow("CONFLICT_NEWER_VERSION");
    ownershipMock.mockRejectedValueOnce(new Error("Violation d'accès : Le produit 'p_other' n'appartient pas à votre boutique."));
    await expect(StorePageService.savePageDraft("s1", "home", { root: { props: {} }, content: [{ type: "ProductGridBlock", props: { id: "pg1", productIds: ["p_other"] } }] }, 1)).rejects.toThrow("Violation d'accès");

    const pub = await StorePageService.publishPage("s1", "home", 1, "Première publication");
    expect(pub.published.versionNumber).toBe(1);
    const c1 = await StorePageService.saveCheckpoint("s1", "home", 1, "Snap 1");
    const c2 = await StorePageService.saveCheckpoint("s1", "home", 1, "Snap 2");
    expect(c1.historyId).not.toBe(c2.historyId);
    await StorePageService.savePageDraft("s1", "home", { root: { props: { schemaVersion: 4 } }, content: [{ type: "AtomHeading", props: { id: "h1", text: "A" } }, { type: "RichEditorialText", props: { id: "rt1", body: "<p>B</p>" } }] }, 1);
    await expect(StorePageService.rollbackPage("s1", "home", "pub_other_v1", 2)).rejects.toThrow("introuvable");
    memDb.set("store_pages/s1/history/foreign_chk", { historyId: "foreign_chk", pageId: "other_page", sellerId: "s1", kind: "checkpoint", schemaVersion: 4, versionNumber: 0, label: "X", puckData: pub.published.puckData, createdAt: "2027-01-01T00:00:00.000Z", createdBy: "s1" });
    await expect(StorePageService.rollbackPage("s1", "home", "foreign_chk", 2)).rejects.toThrow("Violation d'accès");
    const rolled = await StorePageService.rollbackPage("s1", "home", pub.historyEntry.historyId, 2);
    expect(rolled.draft.draftRevision).toBe(3);
    expect(rolled.meta.nodeCount).toBe(1);
    ownershipMock.mockImplementationOnce(async () => {
      const cur = memDb.get("store_pages/s1/drafts/home")!;
      memDb.set("store_pages/s1/drafts/home", { ...cur, draftRevision: 4 });
    });
    await expect(StorePageService.publishPage("s1", "home", 4, "TOCTOU race")).rejects.toThrow("CONFLICT_NEWER_VERSION");
  });

  it("gère symboles (révision stricte) et médias (dédoublonnage SHA-256, filtre accent-free, owner)", async () => {
    const s1 = await StoreSymbolService.saveSymbol("s1", "announcement_bar", { data: { text: "Livraison 69 wilayas" }, expectedRevision: 0, publish: true });
    expect(s1.revision).toBe(1);
    expect(s1.publishedData).toEqual({ text: "Livraison 69 wilayas" });
    await expect(StoreSymbolService.saveSymbol("s1", "announcement_bar", { data: { text: "Stale" }, expectedRevision: 0 })).rejects.toThrow("CONFLICT_NEWER_VERSION");

    const hashA = "1".repeat(64);
    const first = await StoreMediaService.registerMediaAsset("s1", { url: "https://storage.googleapis.com/o/ete.webp", name: "Bannière Été", mimeType: "image/webp", type: "image", folder: "banners", bytes: 4000, sha256: hashA });
    const second = await StoreMediaService.registerMediaAsset("s1", { url: "https://storage.googleapis.com/o/ete.webp", name: "Copie", mimeType: "image/webp", type: "image", folder: "banners", bytes: 4000, sha256: hashA });
    expect(first.deduplicated).toBe(false);
    expect(second.deduplicated).toBe(true);
    expect(second.asset.id).toBe(first.asset.id);
    const filtered = await StoreMediaService.listMediaPaginated("s1", { folder: "banners", q: "banniere ete", limit: 10 });
    expect(filtered.items).toHaveLength(1);
    await expect(StoreMediaService.deleteMediaAsset("s2", first.asset.id)).rejects.toThrow("introuvable");
    memDb.set("store_media/s1/assets/alien_doc", { ...first.asset, id: "alien_doc", sellerId: "s_other" });
    await expect(StoreMediaService.deleteMediaAsset("s1", "alien_doc")).rejects.toThrow("Violation d'accès");
  });

  it("protège les collections V4, configure firestore.indexes.json et mappe les codes HTTP", () => {
    expect(PROTECTED_COLLECTIONS).toContain("store_pages");
    expect(PROTECTED_COLLECTIONS).toContain("store_symbols");
    expect(PROTECTED_COLLECTIONS).toContain("store_media");

    const idx = JSON.parse(fs.readFileSync(path.resolve("firestore.indexes.json"), "utf8")) as {
      indexes: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string }> }>;
      fieldOverrides: Array<{ collectionGroup: string; fieldPath: string; indexes: unknown[] }>;
    };
    const disabled = new Set(idx.fieldOverrides.filter((f) => f.indexes.length === 0).map((f) => `${f.collectionGroup}.${f.fieldPath}`));
    expect(disabled.has("store_layout_drafts.draft")).toBe(true);
    expect(disabled.has("drafts.puckData")).toBe(true);
    expect(disabled.has("published.puckData")).toBe(true);
    expect(disabled.has("history.puckData")).toBe(true);
    expect(idx.indexes.some((i) => i.collectionGroup === "history" && i.fields.map((f) => f.fieldPath).join(",") === "pageId,kind,createdAt")).toBe(true);

    const r400 = makeValidRes();
    sendStudioV4Error(r400 as unknown as import("express").Response, "PUT /draft", new Error("REVISION_REQUIRED : missing"), "err");
    expect(r400.statusCode).toBe(400);
    const r409 = makeValidRes();
    sendStudioV4Error(r409 as unknown as import("express").Response, "PUT /draft", new Error("CONFLICT_NEWER_VERSION rév. serveur #7 vs soumise #3"), "err");
    expect(r409.statusCode).toBe(409);
    expect((r409.body as { serverRevision?: number }).serverRevision).toBe(7);
  });
});
