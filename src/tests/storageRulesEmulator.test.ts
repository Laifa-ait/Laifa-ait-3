import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import { initializeTestEnvironment, RulesTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { initializeApp, deleteApp, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';
import { PRODUCTION_FIRESTORE_DATABASE_ID } from '../config/firestoreDatabase';

const hasEmulator = process.env.FIREBASE_EMULATOR_ACTIVE === "true";
const TARGET_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'demo-olmart-test';
const TARGET_FIRESTORE_DB = process.env.STORAGE_RULES_FIRESTORE_DATABASE_ID || PRODUCTION_FIRESTORE_DATABASE_ID;
const STORAGE_RULES_PATH = process.env.STORAGE_RULES_EMULATOR_PATH || path.resolve(process.cwd(), 'storage.rules');
const FIRESTORE_EMULATOR_HOST = '127.0.0.1';
const FIRESTORE_EMULATOR_PORT = 8085;

describe.skipIf(!hasEmulator)('Firebase Storage Security Rules - Real Emulator Suite', () => {
  let testEnv: RulesTestEnvironment;
  let adminApp: App | null = null;
  let namedDb: Firestore | null = null;

  beforeAll(async () => {
    if (!hasEmulator) return;
    process.env.FIRESTORE_EMULATOR_HOST =
      process.env.FIRESTORE_EMULATOR_HOST || `${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`;

    testEnv = await initializeTestEnvironment({
      projectId: TARGET_PROJECT_ID,
      storage: {
        rules: fs.readFileSync(STORAGE_RULES_PATH, 'utf8'),
        host: '127.0.0.1',
        port: 9199,
      },
      firestore: {
        rules: fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8'),
        host: FIRESTORE_EMULATOR_HOST,
        port: FIRESTORE_EMULATOR_PORT,
      },
    });

    adminApp = initializeApp(
      { projectId: TARGET_PROJECT_ID },
      `storage-rules-seeder-${Date.now()}`
    );
    namedDb = TARGET_FIRESTORE_DB === '(default)' ? getFirestore(adminApp) : getFirestore(adminApp, TARGET_FIRESTORE_DB);
  });

  afterAll(async () => {
    if (adminApp) {
      await deleteApp(adminApp);
      adminApp = null;
      namedDb = null;
    }
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  beforeEach(async () => {
    if (!hasEmulator || !testEnv || !namedDb) return;
    await testEnv.clearFirestore();
    const clearNamedDbRes = await fetch(
      `http://${FIRESTORE_EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}/emulator/v1/projects/${TARGET_PROJECT_ID}/databases/${TARGET_FIRESTORE_DB}/documents`,
      { method: 'DELETE' }
    );
    if (!clearNamedDbRes.ok) {
      throw new Error(`Failed to clear named Firestore DB ${TARGET_FIRESTORE_DB}: HTTP ${clearNamedDbRes.status}`);
    }
    await testEnv.clearStorage();

    // Seed Firestore documents in the named database referenced by storage.rules
    await namedDb.collection('users').doc('admin_user').set({
      role: 'admin',
      email: 'admin@olmart.dz'
    });

    await namedDb.collection('users').doc('user_A').set({
      role: 'buyer',
      email: 'userA@olmart.dz'
    });

    await namedDb.collection('users').doc('user_B').set({
      role: 'buyer',
      email: 'userB@olmart.dz'
    });

    await namedDb.collection('users').doc('seller_S').set({
      role: 'seller',
      status: 'active',
      email: 'sellerS@olmart.dz'
    });

    await namedDb.collection('users').doc('seller_pending').set({
      role: 'seller',
      status: 'pending',
      email: 'sellerPending@olmart.dz'
    });

    await namedDb.collection('supportTickets').doc('ticket_A').set({
      userId: 'user_A',
      subject: 'Ticket by User A'
    });

    await namedDb.collection('supportTickets').doc('ticket_B').set({
      userId: 'user_B',
      subject: 'Ticket by User B'
    });

    await namedDb.collection('orders').doc('order_A').set({
      userId: 'user_A',
      buyerId: 'user_A',
      sellerId: 'seller_S',
      sellerIds: ['seller_S']
    });

    await namedDb.collection('orders').doc('order_B').set({
      userId: 'user_B',
      buyerId: 'user_B',
      sellerId: 'seller_S',
      sellerIds: ['seller_S']
    });

    await namedDb.collection('disputes').doc('dispute_A').set({
      buyerId: 'user_A',
      userId: 'user_A',
      sellerId: 'seller_S'
    });

    await namedDb.collection('disputes').doc('dispute_B').set({
      buyerId: 'user_B',
      userId: 'user_B',
      sellerId: 'seller_S'
    });
  });

  const dummyImageBytes = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]);
  const imageMetadata = { contentType: 'image/jpeg' };
  const upload = (task: PromiseLike<unknown>): Promise<unknown> => Promise.resolve(task);

  describe('SCENARIO A: Utilisateur A -> Ressource A (EXPECTED: ALLOW)', () => {
    it('allows User A to upload and read attachment in their own support ticket', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('support/ticket_A/document.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows User A (buyer) to upload and read attachment in their own dispute', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('disputes/dispute_A/proof.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows User A (buyer) to upload and read return attachment in their own order', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('returns/order_A/damaged.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows User A (buyer) to upload and read chat images in their own order', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('chat_images/order_A/msg_photo.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });
  });

  describe('SCENARIO B: Utilisateur A -> Ressource B (EXPECTED: DENY)', () => {
    it('denies User A from writing to User B support ticket', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('support/ticket_B/evil.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });

    it('denies User A from reading User B support ticket attachment', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('support/ticket_B/secret.jpg');
      await assertFails(ref.getDownloadURL());
    });

    it('denies User A from writing to User B dispute', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('disputes/dispute_B/intruder.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });

    it('denies User A from writing to User B return request', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('returns/order_B/fake_return.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });

    it('denies User A from reading or writing User B chat images', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('chat_images/order_B/spy.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertFails(ref.getDownloadURL());
    });
  });

  describe('SCENARIO C: Utilisateur A -> Ressource B avec filename commençant par UID_A (EXPECTED: DENY)', () => {
    it('denies IDOR bypass attempt in support/ with user_A_ prefixed filename', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('support/ticket_B/user_A_exploit.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });

    it('denies IDOR bypass attempt in disputes/ with user_A_ prefixed filename', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('disputes/dispute_B/user_A_exploit.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });

    it('denies IDOR bypass attempt in returns/ with user_A_ prefixed filename', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('returns/order_B/user_A_exploit.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });

    it('denies IDOR bypass attempt in chat_images/ with user_A_ prefixed filename', async () => {
      const userAStorage = testEnv.authenticatedContext('user_A').storage();
      const ref = userAStorage.ref('chat_images/order_B/user_A_exploit.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
    });
  });

  describe('SCENARIO D: Utilisateur non authentifié -> Ressource privée (EXPECTED: DENY)', () => {
    it('denies unauthenticated read/write to support/', async () => {
      const unauthStorage = testEnv.unauthenticatedContext().storage();
      const ref = unauthStorage.ref('support/ticket_A/unauth.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertFails(ref.getDownloadURL());
    });

    it('denies unauthenticated read/write to disputes/', async () => {
      const unauthStorage = testEnv.unauthenticatedContext().storage();
      const ref = unauthStorage.ref('disputes/dispute_A/unauth.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertFails(ref.getDownloadURL());
    });

    it('denies unauthenticated read/write to returns/', async () => {
      const unauthStorage = testEnv.unauthenticatedContext().storage();
      const ref = unauthStorage.ref('returns/order_A/unauth.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertFails(ref.getDownloadURL());
    });

    it('denies unauthenticated read/write to chat_images/', async () => {
      const unauthStorage = testEnv.unauthenticatedContext().storage();
      const ref = unauthStorage.ref('chat_images/order_A/unauth.jpg');
      await assertFails(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertFails(ref.getDownloadURL());
    });

    it('denies unauthenticated read/write to kyc/', async () => {
      const unauthStorage = testEnv.unauthenticatedContext().storage();
      const ref = unauthStorage.ref('kyc/user_A/id_card.pdf');
      await assertFails(upload(ref.put(dummyImageBytes, { contentType: 'application/pdf' })));
      await assertFails(ref.getDownloadURL());
    });
  });

  describe('SCENARIO E: Participant légitime -> Ressource correspondante (EXPECTED: ALLOW)', () => {
    it('allows legitimate Seller S to read and upload chat image in order_A', async () => {
      const sellerStorage = testEnv.authenticatedContext('seller_S').storage();
      const ref = sellerStorage.ref('chat_images/order_A/shipping_proof.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows legitimate Seller S to read and upload dispute evidence in dispute_A', async () => {
      const sellerStorage = testEnv.authenticatedContext('seller_S').storage();
      const ref = sellerStorage.ref('disputes/dispute_A/defense_proof.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows legitimate Seller S to view return details for order_A', async () => {
      const sellerStorage = testEnv.authenticatedContext('seller_S').storage();
      const ref = sellerStorage.ref('returns/order_A/seller_check.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });
  });

  describe('SCENARIO F: Administrateur légitime (EXPECTED: ALLOW)', () => {
    it('allows Admin to read and write in any support ticket', async () => {
      const adminStorage = testEnv.authenticatedContext('admin_user', { admin: true, role: 'admin' }).storage();
      const ref = adminStorage.ref('support/ticket_B/admin_reply.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows Admin to read and write in any dispute', async () => {
      const adminStorage = testEnv.authenticatedContext('admin_user', { admin: true, role: 'admin' }).storage();
      const ref = adminStorage.ref('disputes/dispute_B/admin_verdict.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows Admin to read and write in any return request', async () => {
      const adminStorage = testEnv.authenticatedContext('admin_user', { admin: true, role: 'admin' }).storage();
      const ref = adminStorage.ref('returns/order_B/admin_decision.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });

    it('allows Admin to read and write in any chat_images/', async () => {
      const adminStorage = testEnv.authenticatedContext('admin_user', { admin: true, role: 'admin' }).storage();
      const ref = adminStorage.ref('chat_images/order_B/admin_moderation.jpg');
      await assertSucceeds(upload(ref.put(dummyImageBytes, imageMetadata)));
      await assertSucceeds(ref.getDownloadURL());
    });
  });

  describe('SCENARIO G: Anti-Stored XSS SVG blocking (P0-bis NEW-03)', () => {
    const svgBytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

    it('denies image/svg+xml uploads on /products/{sellerId}/images and /users/{uid}/avatar', async () => {
      const sellerStorage = testEnv.authenticatedContext('seller_S', { role: 'seller' }).storage();
      const userStorage = testEnv.authenticatedContext('user_A').storage();

      await assertFails(
        upload(
          sellerStorage
            .ref('products/seller_S/images/xss.svg')
            .put(svgBytes, { contentType: 'image/svg+xml' })
        )
      );
      await assertFails(
        upload(
          sellerStorage
            .ref('products/seller_S/images/disguised.png')
            .put(svgBytes, { contentType: 'image/svg+xml' })
        )
      );
      await assertFails(
        upload(
          userStorage
            .ref('users/user_A/avatar/xss.svg')
            .put(svgBytes, { contentType: 'image/svg+xml' })
        )
      );
      await assertFails(
        upload(
          userStorage
            .ref('users/user_A/avatar/disguised.webp')
            .put(svgBytes, { contentType: 'image/svg+xml' })
        )
      );
    });

    it('allows image/webp and image/jpeg uploads on /products/{sellerId}/images and /users/{uid}/avatar', async () => {
      const sellerStorage = testEnv.authenticatedContext('seller_S', { role: 'seller' }).storage();
      const userStorage = testEnv.authenticatedContext('user_A').storage();

      await assertSucceeds(
        upload(
          sellerStorage
            .ref('products/seller_S/images/photo.webp')
            .put(dummyImageBytes, { contentType: 'image/webp' })
        )
      );
      await assertSucceeds(
        upload(
          sellerStorage
            .ref('products/seller_S/images/photo.jpg')
            .put(dummyImageBytes, { contentType: 'image/jpeg' })
        )
      );
      await assertSucceeds(
        upload(
          userStorage
            .ref('users/user_A/avatar/profile.webp')
            .put(dummyImageBytes, { contentType: 'image/webp' })
        )
      );
      await assertSucceeds(
        upload(
          userStorage
            .ref('users/user_A/avatar/profile.jpg')
            .put(dummyImageBytes, { contentType: 'image/jpeg' })
        )
      );

      const pendingSellerStorage = testEnv.authenticatedContext('seller_pending', { role: 'seller' }).storage();
      await assertFails(
        upload(
          pendingSellerStorage
            .ref('products/seller_pending/images/pending.webp')
            .put(dummyImageBytes, { contentType: 'image/webp' })
        )
      );
    });
  });
});
