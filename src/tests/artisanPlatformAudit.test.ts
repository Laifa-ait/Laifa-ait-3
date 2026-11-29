import { describe, it, expect, vi, beforeEach } from "vitest";
import { sanitizeRedirectPath, buildArtisanAuthUrl } from "../utils/authRedirect";
import { isValidAlgerianPhone, normalizeAlgerianPhone } from "../domains/artisan/services/artisanProfileSync";
import {
  isValidArtisanDocId,
  isValidArtisanStatus,
  isSafeHttpOrRelativeUrl,
  isSafeMediaUrl,
  sanitizeMediaUrlList,
  allowAdEventByRateLimit,
  resetAdEventRateLimitForTests,
} from "../domains/artisan/artisanValidation";

type MockDocData = Record<string, unknown>;

const collections: Record<string, Map<string, MockDocData>> = {
  artisan_profiles: new Map(),
  artisan_reviews: new Map(),
  artisan_quote_requests: new Map(),
  artisan_offers: new Map(),
  conversations: new Map(),
  users: new Map(),
};

const subMessages: Record<string, MockDocData[]> = {};
let autoId = 1;

function resetStore() {
  Object.values(collections).forEach((m) => m.clear());
  Object.keys(subMessages).forEach((k) => delete subMessages[k]);
  autoId = 1;
}

function makeDocRef(colName: string, docId: string) {
  return {
    id: docId,
    async get() {
      const data = collections[colName]?.get(docId);
      return { id: docId, exists: Boolean(data), data: () => data };
    },
    async set(data: MockDocData, opts?: { merge?: boolean }) {
      const prev = opts?.merge ? collections[colName]?.get(docId) || {} : {};
      collections[colName].set(docId, { ...prev, ...data });
    },
    async update(patch: MockDocData) {
      const prev = collections[colName]?.get(docId) || {};
      const next: MockDocData = { ...prev };
      for (const [k, v] of Object.entries(patch)) {
        if (v && typeof v === "object" && "__inc" in (v as Record<string, unknown>)) {
          next[k] = Number(next[k] || 0) + Number((v as { __inc: number }).__inc);
        } else {
          next[k] = v;
        }
      }
      collections[colName].set(docId, next);
    },
    collection(sub: string) {
      return {
        async add(msg: MockDocData) {
          const key = `${colName}/${docId}/${sub}`;
          subMessages[key] = subMessages[key] || [];
          subMessages[key].push(msg);
          return { id: `msg_${autoId++}` };
        },
      };
    },
  };
}

function makeQuery(colName: string, filters: Array<[string, unknown]> = []) {
  return {
    where(field: string, _op: string, value: unknown) {
      return makeQuery(colName, [...filters, [field, value]]);
    },
    orderBy() {
      return makeQuery(colName, filters);
    },
    limit() {
      return makeQuery(colName, filters);
    },
    async get() {
      const map = collections[colName] || new Map();
      const docs = Array.from(map.entries())
        .filter(([, data]) => filters.every(([f, v]) => data[f] === v))
        .map(([id, data]) => ({
          id,
          ref: makeDocRef(colName, id),
          data: () => data,
        }));
      return { empty: docs.length === 0, docs };
    },
  };
}

vi.mock("../config/firebase-admin", () => ({
  admin: {
    firestore: {
      FieldValue: {
        increment: (n: number) => ({ __inc: n }),
      },
    },
  },
  db: {
    collection(name: string) {
      return {
        doc(id?: string) {
          return makeDocRef(name, id || `doc_${autoId++}`);
        },
        where(field: string, _op: string, value: unknown) {
          return makeQuery(name, [[field, value]]);
        },
        async add(data: MockDocData) {
          const id = `doc_${autoId++}`;
          collections[name].set(id, data);
          return { id };
        },
      };
    },
    batch() {
      const ops: Array<() => Promise<void>> = [];
      return {
        update(ref: { update: (p: MockDocData) => Promise<void> }, patch: MockDocData) {
          ops.push(() => ref.update(patch));
        },
        async commit() {
          for (const op of ops) await op();
        },
      };
    },
    async runTransaction<T>(fn: (tx: {
      get: (ref: ReturnType<typeof makeDocRef>) => Promise<{ id: string; exists: boolean; data: () => MockDocData | undefined }>;
      set: (ref: ReturnType<typeof makeDocRef>, data: MockDocData) => void;
      update: (ref: ReturnType<typeof makeDocRef>, patch: MockDocData) => void;
    }) => Promise<T>): Promise<T> {
      const writes: Array<() => Promise<void>> = [];
      const tx = {
        get: (ref: ReturnType<typeof makeDocRef>) => ref.get(),
        set: (ref: ReturnType<typeof makeDocRef>, data: MockDocData) => {
          writes.push(() => ref.set(data));
        },
        update: (ref: ReturnType<typeof makeDocRef>, patch: MockDocData) => {
          writes.push(() => ref.update(patch));
        },
      };
      const result = await fn(tx);
      for (const w of writes) await w();
      return result;
    },
  },
}));

vi.mock("../domains/artisan/services/artisanPublic.service", () => ({
  ArtisanPublicService: {
    getArtisanById: async (id: string) => {
      const data = collections.artisan_profiles.get(id);
      return data ? { id, ...data } : null;
    },
  },
}));

import { ArtisanReviewsService } from "../domains/artisan/services/artisanReviews.service";
import { ArtisanQuotesService } from "../domains/artisan/services/artisanQuotes.service";
import { ArtisanProfileService } from "../domains/artisan/services/artisanProfile.service";

describe("Olma Artisans End-to-End Audit Guarantees", () => {
  beforeEach(() => {
    resetStore();
    collections.artisan_profiles.set("art_1", {
      userId: "uid_artisan_1",
      fullName: "Karim Plombier",
      tradeId: "plomberie",
      tradeName: "Plomberie",
      rating: 5,
      reviewCount: 0,
      completedJobsCount: 0,
      status: "approved",
    });
    collections.artisan_offers.set("off_1", {
      artisanId: "art_1",
      artisanName: "Karim Plombier",
      artisanRating: 5,
      artisanReviewCount: 0,
      status: "active",
    });
  });

  it("blocks open-redirect payloads and builds clean artisan auth URLs", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBeNull();
    expect(sanitizeRedirectPath("https://evil.com")).toBeNull();
    expect(sanitizeRedirectPath("/artisans/devenir-artisan?tradeId=plomberie")).toBe(
      "/artisans/devenir-artisan?tradeId=plomberie"
    );
    expect(buildArtisanAuthUrl("/artisans/devenir-artisan", "signup")).toBe(
      "/auth?mode=signup&redirect=%2Fartisans%2Fdevenir-artisan"
    );
  });

  it("validates Algerian phone numbers and rejects invalid applications", async () => {
    expect(isValidAlgerianPhone("0550 12 34 56")).toBe(true);
    expect(isValidAlgerianPhone("+213661234567")).toBe(true);
    expect(isValidAlgerianPhone("12345")).toBe(false);
    expect(normalizeAlgerianPhone("05 50 12-34.56")).toBe("0550123456");

    const bad = await ArtisanProfileService.applyArtisan("uid_new", "new@dz.com", {
      fullName: "Amine",
      phone: "123",
      bio: "Pro",
      tradeId: "plomberie",
      tradeName: "Plomberie",
      specialties: [],
      yearsOfExperience: 3,
      wilaya: "Alger",
      wilayaCode: "16",
      commune: "Hydra",
    });
    expect(bad.success).toBe(false);
    expect(bad.error).toContain("invalide");
  });

  it("calculates review average & count exactly once without double-counting and blocks self-reviews", async () => {
    const selfRes = await ArtisanReviewsService.addReview({
      artisanId: "art_1",
      userId: "uid_artisan_1",
      userName: "Karim",
      rating: 5,
      comment: "Auto avis",
    });
    expect(selfRes.success).toBe(false);

    const r1 = await ArtisanReviewsService.addReview({
      artisanId: "art_1",
      userId: "uid_client_1",
      userName: "Yasmine",
      rating: 4,
      comment: "Très propre",
    });
    expect(r1.success).toBe(true);
    expect(collections.artisan_profiles.get("art_1")?.reviewCount).toBe(1);
    expect(collections.artisan_profiles.get("art_1")?.rating).toBe(4);
    expect(collections.artisan_offers.get("off_1")?.artisanReviewCount).toBe(1);

    const r2 = await ArtisanReviewsService.addReview({
      artisanId: "art_1",
      userId: "uid_client_2",
      userName: "Walid",
      rating: 5,
      comment: "Parfait",
    });
    expect(r2.success).toBe(true);
    expect(collections.artisan_profiles.get("art_1")?.reviewCount).toBe(2);
    expect(collections.artisan_profiles.get("art_1")?.rating).toBe(4.5);

    // Same client cannot submit duplicate reviews to inflate or tank rating
    const duplicateRes = await ArtisanReviewsService.addReview({
      artisanId: "art_1",
      userId: "uid_client_1",
      userName: "Yasmine",
      rating: 1,
      comment: "Spam duplicate",
    });
    expect(duplicateRes.success).toBe(false);
    expect(collections.artisan_profiles.get("art_1")?.reviewCount).toBe(2);
    expect(collections.artisan_profiles.get("art_1")?.rating).toBe(4.5);
  });

  it("blocks unsafe URL schemes, invalid statuses/IDs, and rapid duplicate ad events", async () => {
    expect(isSafeHttpOrRelativeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("//evil.com/phish")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("/artisans/offres/off_1")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("https://olmart.dz/shops")).toBe(true);

    expect(isSafeMediaUrl("http://insecure.example/img.jpg")).toBe(false);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("https://firebasestorage.googleapis.com/v0/b/test/img.jpg")).toBe(true);
    expect(
      sanitizeMediaUrlList([
        "javascript:alert(1)",
        "https://cdn.example.com/a.jpg",
        "/assets/local.jpg",
        "data:image/svg+xml,<svg/>",
      ])
    ).toEqual(["https://cdn.example.com/a.jpg", "/assets/local.jpg"]);

    expect(isValidArtisanDocId("art_123-abc")).toBe(true);
    expect(isValidArtisanDocId("../etc/passwd")).toBe(false);
    expect(isValidArtisanDocId("a")).toBe(false);

    expect(isValidArtisanStatus("approved")).toBe(true);
    expect(isValidArtisanStatus("superadmin")).toBe(false);

    resetAdEventRateLimitForTests();
    expect(allowAdEventByRateLimit("10.0.0.1", "camp_1", "click")).toBe(true);
    expect(allowAdEventByRateLimit("10.0.0.1", "camp_1", "click")).toBe(false);
    expect(allowAdEventByRateLimit("10.0.0.1", "camp_1", "lead")).toBe(true);

    const badAvatar = await ArtisanProfileService.updateMyProfile("uid_artisan_1", {
      avatarUrl: "javascript:alert(document.cookie)",
    });
    expect(badAvatar.success).toBe(false);
    expect(badAvatar.error).toContain("HTTPS");
  });

  it("enforces strict quote order state machine transitions and appends system chat updates", async () => {
    collections.artisan_quote_requests.set("q_1", {
      artisanId: "art_1",
      artisanUserId: "uid_artisan_1",
      clientId: "uid_client_1",
      conversationId: "conv_1",
      status: "pending",
      createdAt: "2026-11-24T10:00:00.000Z",
      updatedAt: "2026-11-24T10:00:00.000Z",
    });

    // Client cannot price a quote
    const forbiddenPrice = await ArtisanQuotesService.updateQuoteRequestStatus(
      "uid_client_1",
      "q_1",
      "responded",
      { proposedPriceDzd: 5000 }
    );
    expect(forbiddenPrice.success).toBe(false);

    // Artisan sends quote proposal
    const responded = await ArtisanQuotesService.updateQuoteRequestStatus(
      "uid_artisan_1",
      "q_1",
      "responded",
      { proposedPriceDzd: 7500, proposedDelay: "Sous 24h", artisanResponse: "Pièces incluses" }
    );
    expect(responded.success).toBe(true);
    expect(responded.request?.status).toBe("responded");
    expect(responded.request?.proposedPriceDzd).toBe(7500);
    expect(subMessages["conversations/conv_1/messages"]?.length).toBe(1);

    // Artisan cannot accept their own quote
    const artisanAccept = await ArtisanQuotesService.updateQuoteRequestStatus(
      "uid_artisan_1",
      "q_1",
      "accepted"
    );
    expect(artisanAccept.success).toBe(false);

    // Client accepts quote
    const accepted = await ArtisanQuotesService.updateQuoteRequestStatus(
      "uid_client_1",
      "q_1",
      "accepted"
    );
    expect(accepted.success).toBe(true);

    // Client confirms completion -> increments completedJobsCount atomically
    const completed = await ArtisanQuotesService.updateQuoteRequestStatus(
      "uid_client_1",
      "q_1",
      "completed"
    );
    expect(completed.success).toBe(true);
    expect(collections.artisan_profiles.get("art_1")?.completedJobsCount).toBe(1);
    expect(subMessages["conversations/conv_1/messages"]?.length).toBe(3);

    // Terminal state cannot transition again
    const invalidAfterDone = await ArtisanQuotesService.updateQuoteRequestStatus(
      "uid_client_1",
      "q_1",
      "cancelled"
    );
    expect(invalidAfterDone.success).toBe(false);
  });
});
