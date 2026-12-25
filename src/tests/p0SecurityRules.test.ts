import { describe, it, beforeAll, afterAll, beforeEach } from "vitest";
import {
  initializeTestEnvironment,
  RulesTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import * as fs from "fs";
import * as path from "path";

const firestoreRulesContent = fs.readFileSync(
  path.resolve(process.cwd(), "firestore.rules"),
  "utf8"
);

const hasEmulator = process.env.FIREBASE_EMULATOR_ACTIVE === "true";

describe.skipIf(!hasEmulator)("P0 Firestore Security Rules Hardening (Emulator)", () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    if (!hasEmulator) return;
    testEnv = await initializeTestEnvironment({
      projectId: process.env.FIREBASE_PROJECT_ID || "demo-olmart-test",
      firestore: {
        rules: firestoreRulesContent,
        host: "127.0.0.1",
        port: 8085,
      },
    });
  });

  afterAll(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  beforeEach(async () => {
    if (!hasEmulator || !testEnv) return;
    await testEnv.clearFirestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.collection("shops").doc("seller_1").set({
        ownerId: "seller_1",
        sellerId: "seller_1",
        shopName: "Boutique Olmart",
        description: "Description initiale",
        isVerified: false,
        commissionRate: 0.1,
        trustScore: 75,
        followersCount: 12,
      });
      await db.collection("reviews").doc("rev_1").set({
        userId: "buyer_1",
        productId: "prod_1",
        rating: 5,
        comment: "Très bon produit",
        verifiedPurchase: true,
      });
      await db.collection("reviews").doc("rev_flagged").set({
        userId: "buyer_1",
        productId: "prod_1",
        rating: 1,
        comment: "Contenu signalé",
        status: "flagged",
      });
      await db.collection("homepage_versions").doc("v_draft").set({
        name: "Brouillon accueil",
        createdAt: "2026-12-01T00:00:00.000Z",
      });
      await db.collection("disputes").doc("disp_1").set({
        buyerId: "buyer_1",
        sellerId: "seller_1",
        userId: "buyer_1",
        status: "open",
        reason: "Produit endommagé",
      });
      await db.collection("ad_events").doc("evt_1").set({
        campaignId: "camp_1",
        type: "impression",
      });
      await db.collection("olma_univers_waitlist").doc("wl_1").set({
        appId: "olma-auto",
        email: "user@example.com",
      });
      await db.collection("users").doc("seller_1").set({
        role: "seller",
        status: "active",
      });
      await db.collection("users").doc("seller_new").set({
        role: "seller",
        status: "active",
      });
      await db.collection("users").doc("buyer_no_seller").set({
        role: "buyer",
        status: "active",
      });
      await db.collection("pushTokens").doc("userA").set({
        userId: "userA",
        token: "token_a",
      });
      await db
        .collection("seller_custom_pages")
        .doc("page_a")
        .collection("versions")
        .doc("v1")
        .set({
          sellerId: "sellerA",
          title: "Version A",
        });
      await db.collection("user_documents").doc("doc_a").set({
        userId: "userA",
        status: "pending",
        name: "Carte ID",
      });
      await db.collection("supportTickets").doc("ticket_a").set({
        userId: "userA",
        status: "open",
        assignedTo: "agent_1",
        subject: "Aide commande",
      });
    });
  });

  describe("/shops/{shopId}", () => {
    it("allows public read and rejects privileged fields on create", async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertSucceeds(unauthDb.collection("shops").doc("seller_1").get());

      const sellerDb = testEnv.authenticatedContext("seller_new").firestore();
      await assertSucceeds(
        sellerDb.collection("shops").doc("seller_new").set({
          ownerId: "seller_new",
          shopName: "Nouvelle Boutique",
          description: "Ma boutique",
        })
      );

      const buyerDb = testEnv.authenticatedContext("buyer_no_seller").firestore();
      await assertFails(
        buyerDb.collection("shops").doc("buyer_no_seller").set({
          ownerId: "buyer_no_seller",
          shopName: "Non Seller Shop",
        })
      );

      for (const field of [
        { isVerified: true },
        { commissionRate: 0 },
        { trustScore: 100 },
        { followersCount: 9999 },
      ]) {
        await assertFails(
          sellerDb.collection("shops").doc("seller_bad").set({
            ownerId: "seller_new",
            shopName: "Hack",
            ...field,
          })
        );
      }
    });

    it("allows owner to update safe fields while blocking authority/identity mutations", async () => {
      const ownerDb = testEnv.authenticatedContext("seller_1").firestore();
      const shopRef = ownerDb.collection("shops").doc("seller_1");

      await assertSucceeds(
        shopRef.update({
          shopName: "Boutique Olmart Pro",
          description: "Nouvelle description",
        })
      );

      for (const patch of [
        { isVerified: true },
        { commissionRate: 0.01 },
        { trustScore: 100 },
        { followersCount: 5000 },
        { ownerId: "other_user" },
        { sellerId: "other_user" },
      ]) {
        await assertFails(shopRef.update(patch));
      }

      const otherDb = testEnv.authenticatedContext("attacker_1").firestore();
      await assertFails(
        otherDb.collection("shops").doc("seller_1").update({ shopName: "Hijack" })
      );

      await assertFails(shopRef.delete());

      const adminDb = testEnv.authenticatedContext("admin_1", { admin: true }).firestore();
      await assertSucceeds(
        adminDb.collection("shops").doc("seller_1").update({
          isVerified: true,
          commissionRate: 0.05,
        })
      );
      await assertSucceeds(adminDb.collection("shops").doc("seller_1").delete());
    });
  });

  describe("/reviews/{id} (server-only writes)", () => {
    it("allows public read and denies all direct client writes", async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();
      const buyerDb = testEnv.authenticatedContext("buyer_1").firestore();
      const adminDb = testEnv.authenticatedContext("admin_1", { admin: true }).firestore();

      await assertSucceeds(unauthDb.collection("reviews").doc("rev_1").get());
      await assertFails(unauthDb.collection("reviews").doc("rev_flagged").get());
      await assertSucceeds(buyerDb.collection("reviews").doc("rev_flagged").get());
      await assertSucceeds(adminDb.collection("reviews").doc("rev_flagged").get());
      await assertFails(unauthDb.collection("homepage_versions").doc("v_draft").get());
      await assertFails(buyerDb.collection("homepage_versions").doc("v_draft").get());
      await assertSucceeds(adminDb.collection("homepage_versions").doc("v_draft").get());
      await assertFails(
        buyerDb.collection("reviews").doc("rev_new").set({
          userId: "buyer_1",
          rating: 99,
          verifiedPurchase: true,
        })
      );
      await assertFails(buyerDb.collection("reviews").doc("rev_1").update({ rating: 1 }));
      await assertFails(buyerDb.collection("reviews").doc("rev_1").delete());
      await assertFails(adminDb.collection("reviews").doc("rev_1").update({ rating: 2 }));
    });
  });

  describe("/disputes/{id} (server-only writes)", () => {
    it("preserves participant/admin reads and denies all direct client writes", async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();
      const buyerDb = testEnv.authenticatedContext("buyer_1").firestore();
      const sellerDb = testEnv.authenticatedContext("seller_1").firestore();
      const outsiderDb = testEnv.authenticatedContext("outsider_1").firestore();
      const adminDb = testEnv.authenticatedContext("admin_1", { admin: true }).firestore();

      await assertFails(unauthDb.collection("disputes").doc("disp_1").get());
      await assertFails(outsiderDb.collection("disputes").doc("disp_1").get());
      await assertSucceeds(buyerDb.collection("disputes").doc("disp_1").get());
      await assertSucceeds(sellerDb.collection("disputes").doc("disp_1").get());
      await assertSucceeds(adminDb.collection("disputes").doc("disp_1").get());

      await assertFails(
        buyerDb.collection("disputes").doc("disp_new").set({
          buyerId: "buyer_1",
          status: "resolved",
        })
      );
      await assertFails(
        buyerDb.collection("disputes").doc("disp_1").update({
          status: "resolved",
          refundAmount: 99999,
        })
      );
      await assertFails(
        sellerDb.collection("disputes").doc("disp_1").update({
          adminDecision: "favor_seller",
        })
      );
      await assertFails(adminDb.collection("disputes").doc("disp_1").delete());
    });
  });

  describe("/ad_events/{id} and /olma_univers_waitlist/{id}", () => {
    it("denies anonymous and non-admin client writes while allowing admin reads", async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();
      const userDb = testEnv.authenticatedContext("user_1").firestore();
      const adminDb = testEnv.authenticatedContext("admin_1", { admin: true }).firestore();

      await assertFails(unauthDb.collection("ad_events").doc("e_anon").set({ type: "click" }));
      await assertFails(userDb.collection("ad_events").doc("e_user").set({ type: "click" }));
      await assertFails(userDb.collection("ad_events").doc("evt_1").get());
      await assertSucceeds(adminDb.collection("ad_events").doc("evt_1").get());

      await assertFails(
        unauthDb.collection("olma_univers_waitlist").doc("w_anon").set({ appId: "olma-auto" })
      );
      await assertFails(
        userDb.collection("olma_univers_waitlist").doc("w_user").set({ appId: "olma-auto" })
      );
      await assertFails(userDb.collection("olma_univers_waitlist").doc("wl_1").get());
      await assertSucceeds(adminDb.collection("olma_univers_waitlist").doc("wl_1").get());
    });
  });

  describe("P0-bis IDOR Fixes (NEW-01, NEW-02)", () => {
    it("blocks userB from overwriting or deleting pushTokens/userA even with userId: userB", async () => {
      const userBDb = testEnv.authenticatedContext("userB").firestore();
      const userADb = testEnv.authenticatedContext("userA").firestore();

      await assertFails(
        userBDb.collection("pushTokens").doc("userA").set({
          userId: "userB",
          token: "spoofed",
        })
      );
      await assertFails(
        userBDb.collection("pushTokens").doc("userA").update({
          userId: "userB",
          token: "spoofed",
        })
      );
      await assertFails(userBDb.collection("pushTokens").doc("userA").delete());
      await assertSucceeds(
        userADb.collection("pushTokens").doc("userA").update({
          token: "rotated_token_a",
        })
      );
    });

    it("blocks sellerB from overwriting or deleting sellerA custom page version", async () => {
      const sellerBDb = testEnv.authenticatedContext("sellerB").firestore();
      const sellerADb = testEnv.authenticatedContext("sellerA").firestore();
      const versionRefB = sellerBDb
        .collection("seller_custom_pages")
        .doc("page_a")
        .collection("versions")
        .doc("v1");
      const versionRefA = sellerADb
        .collection("seller_custom_pages")
        .doc("page_a")
        .collection("versions")
        .doc("v1");

      await assertFails(versionRefB.set({ sellerId: "sellerB", title: "Hijack" }));
      await assertFails(versionRefB.update({ sellerId: "sellerB", title: "Hijack" }));
      await assertFails(versionRefB.delete());
      await assertSucceeds(versionRefA.update({ title: "Version A2" }));
    });
  });

  describe("P0-bis Permissive Rules Hardening (NEW-04, NEW-05, NEW-06, NEW-08)", () => {
    it("blocks self-approval or verified injection on /user_documents/{docId}", async () => {
      const userADb = testEnv.authenticatedContext("userA").firestore();

      await assertFails(
        userADb.collection("user_documents").doc("doc_bad").set({
          userId: "userA",
          status: "approved",
        })
      );
      await assertFails(
        userADb.collection("user_documents").doc("doc_bad2").set({
          userId: "userA",
          verified: true,
        })
      );
      await assertFails(
        userADb.collection("user_documents").doc("doc_a").update({
          status: "approved",
        })
      );
      await assertFails(
        userADb.collection("user_documents").doc("doc_a").update({
          verified: true,
        })
      );
      await assertSucceeds(
        userADb.collection("user_documents").doc("doc_ok").set({
          userId: "userA",
          status: "pending",
          name: "Justificatif",
        })
      );
    });

    it("blocks forged sellerId or approved status on /sponsorship_requests/{id}", async () => {
      const sellerDb = testEnv.authenticatedContext("seller_1", { role: "seller" }).firestore();

      await assertFails(
        sellerDb.collection("sponsorship_requests").doc("sr_bad1").set({
          sellerId: "other_seller",
          status: "pending",
        })
      );
      await assertFails(
        sellerDb.collection("sponsorship_requests").doc("sr_bad2").set({
          sellerId: "seller_1",
          status: "approved",
        })
      );
      await assertSucceeds(
        sellerDb.collection("sponsorship_requests").doc("sr_ok").set({
          sellerId: "seller_1",
          status: "pending",
        })
      );
    });

    it("blocks self-approval on /real_estate_pro_applications and staff fields on /supportTickets", async () => {
      const userADb = testEnv.authenticatedContext("userA").firestore();

      await assertFails(
        userADb.collection("real_estate_pro_applications").doc("app_bad").set({
          userId: "userA",
          status: "approved",
        })
      );
      await assertSucceeds(
        userADb.collection("real_estate_pro_applications").doc("app_ok").set({
          userId: "userA",
          status: "pending",
        })
      );

      await assertFails(
        userADb.collection("supportTickets").doc("ticket_a").update({
          status: "closed",
        })
      );
      await assertFails(
        userADb.collection("supportTickets").doc("ticket_a").update({
          assignedTo: "attacker",
        })
      );
      await assertSucceeds(
        userADb.collection("supportTickets").doc("ticket_a").update({
          subject: "Précision commande",
        })
      );
    });

    it("enforces string length bounds on /site_errors/{id}", async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();

      await assertFails(
        unauthDb.collection("site_errors").doc("err_big_stack").set({
          message: "ok",
          stack: "x".repeat(4001),
        })
      );
      await assertFails(
        unauthDb.collection("site_errors").doc("err_big_url").set({
          message: "ok",
          url: "https://olmart.dz/" + "a".repeat(520),
        })
      );
      await assertSucceeds(
        unauthDb.collection("site_errors").doc("err_ok").set({
          message: "Chunk load failed",
          stack: "Error: boom",
          url: "https://olmart.dz/shop",
          path: "/shop",
          userAgent: "Mozilla/5.0",
        })
      );
    });
  });
});
