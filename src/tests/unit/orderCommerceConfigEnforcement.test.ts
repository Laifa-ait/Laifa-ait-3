import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockStore, mockDb } = vi.hoisted(() => {
  const store = new Map<string, Record<string, unknown>>();
  let counter = 1;
  const makeRef = (collection: string, id?: string) => {
    const docId = id || `${collection}_auto_${counter++}`;
    const path = `${collection}/${docId}`;
    return {
      id: docId,
      path,
      get: async () => {
        const data = store.get(path);
        return { id: docId, exists: data !== undefined, data: () => (data ? { ...data } : undefined) };
      },
    };
  };
  const dbObj = {
    collection: (name: string) => ({
      doc: (id?: string) => makeRef(name, id),
      where: () => ({ get: async () => ({ docs: [] }) }),
    }),
    getAll: async (...refs: Array<{ id: string; path: string }>) =>
      refs.map((ref) => {
        const data = store.get(ref.path);
        return { id: ref.id, exists: data !== undefined, data: () => (data ? { ...data } : undefined) };
      }),
    runTransaction: async <T>(fn: (t: unknown) => Promise<T>): Promise<T> => {
      const tx = {
        get: async (ref: { id: string; path: string }) => {
          const data = store.get(ref.path);
          return { id: ref.id, exists: data !== undefined, data: () => (data ? { ...data } : undefined) };
        },
        getAll: async (...refs: Array<{ id: string; path: string }>) =>
          refs.map((ref) => {
            const data = store.get(ref.path);
            return { id: ref.id, exists: data !== undefined, data: () => (data ? { ...data } : undefined) };
          }),
        set: (ref: { path: string }, data: Record<string, unknown>) => { store.set(ref.path, data); },
        update: () => undefined,
      };
      return fn(tx);
    },
  };
  return { mockStore: store, mockDb: dbObj };
});

vi.mock("../../config/firebase-admin", () => ({
  db: mockDb,
  admin: {
    firestore: {
      FieldValue: {
        serverTimestamp: () => "__TS__",
        increment: (n: number) => ({ __increment: n }),
        arrayUnion: (v: unknown) => ({ __arrayUnion: v }),
      },
      Timestamp: { fromDate: (d: Date) => d },
    },
  },
}));
vi.mock("../../utils/circuitBreaker", () => ({
  orderBreaker: { execute: async <T>(fn: () => Promise<T>) => fn() },
}));
vi.mock("../../utils/transactionTrace", () => ({
  traceTransactionExecution: async <T>(_name: string, fn: () => Promise<T>) => fn(),
}));

import { OrderPlacementService } from "../../domains/order/services/orderPlacement.service";

const BASE_ADDRESS = { fullName: "Amine", phone: "0550123456", wilaya: "Alger", commune: "Hydra", address: "Rue Didouche" };

function seedSellerAndProduct(commerceConfig: Record<string, unknown>, price = 2500) {
  mockStore.set("users/seller-1", { role: "seller", status: "active", shopName: "Atelier Alger", shippingTariffs: { Alger: 600 } });
  mockStore.set("store_configs/seller-1", { sellerId: "seller-1", shopName: "Atelier Alger", commerceConfig });
  mockStore.set("products/prod-1", { sellerId: "seller-1", name: "Sac Cuir", price, stock: 10, status: "active" });
}

describe("OrderPlacementService — enforcement de commerceConfig", () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it("rejette la commande COD si codEnabled === false (code COD_DISABLED_BY_SELLER)", async () => {
    seedSellerAndProduct({ codEnabled: false });
    await expect(
      OrderPlacementService.executeOrderPlacement({
        cart: [{ id: "prod-1", quantity: 1 }],
        shippingAddress: BASE_ADDRESS,
        deliveryMethod: "domicile",
        userId: "buyer-1",
        isGuest: false,
        guestRecoveryToken: null,
        guestTokenHash: null,
      })
    ).rejects.toMatchObject({ code: "COD_DISABLED_BY_SELLER" });
  });

  it("rejette la commande si sous-total vendeur < minOrderAmountDZD", async () => {
    seedSellerAndProduct({ codEnabled: true, minOrderAmountDZD: 5000 }, 2000);
    await expect(
      OrderPlacementService.executeOrderPlacement({
        cart: [{ id: "prod-1", quantity: 2 }],
        shippingAddress: BASE_ADDRESS,
        deliveryMethod: "domicile",
        userId: "buyer-1",
        isGuest: false,
        guestRecoveryToken: null,
        guestTokenHash: null,
      })
    ).rejects.toMatchObject({ code: "MIN_ORDER_AMOUNT_NOT_MET" });
  });

  it("applique la livraison gratuite (0 DA) si sous-total vendeur >= freeShippingThresholdDZD", async () => {
    seedSellerAndProduct({ codEnabled: true, freeShippingThresholdDZD: 5000 }, 2500);
    const result = await OrderPlacementService.executeOrderPlacement({
      cart: [{ id: "prod-1", quantity: 2 }],
      shippingAddress: BASE_ADDRESS,
      deliveryMethod: "domicile",
      userId: "buyer-1",
      isGuest: false,
      guestRecoveryToken: null,
      guestTokenHash: null,
    });
    expect(result.subOrders[0]?.shippingTotal).toBe(0);
    expect(result.total).toBe(5000);
  });
});
