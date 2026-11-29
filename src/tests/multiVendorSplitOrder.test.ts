import { describe, it, expect, vi, beforeEach } from "vitest";

interface MockDocRecord {
  id: string;
  collection: string;
  data: Record<string, unknown> | null;
}

const { mockStore, writtenSets, writtenUpdates, resetCounter, mockDb } = vi.hoisted(() => {
  const store = new Map<string, Record<string, unknown>>();
  const sets: Array<{ path: string; data: Record<string, unknown> }> = [];
  const updates: Array<{ path: string; data: Record<string, unknown> }> = [];
  let counter = 1;

  const makeRef = (collection: string, id?: string) => {
    const docId = id || `${collection}_auto_${counter++}`;
    const path = `${collection}/${docId}`;
    return {
      id: docId,
      path,
      get: async () => {
        const data = store.get(path);
        return {
          id: docId,
          exists: data !== undefined,
          data: () => (data ? { ...data } : undefined),
        };
      },
    };
  };

  const dbObj = {
    collection: (name: string) => ({
      doc: (id?: string) => makeRef(name, id),
      where: () => ({
        get: async () => ({ docs: [] }),
      }),
    }),
    getAll: async (...refs: Array<{ id: string; path: string }>) =>
      refs.map((ref) => {
        const data = store.get(ref.path);
        return {
          id: ref.id,
          exists: data !== undefined,
          data: () => (data ? { ...data } : undefined),
        };
      }),
    runTransaction: async <T>(fn: (t: unknown) => Promise<T>): Promise<T> => {
      const tx = {
        get: async (ref: { id: string; path: string }) => {
          const data = store.get(ref.path);
          return {
            id: ref.id,
            exists: data !== undefined,
            data: () => (data ? { ...data } : undefined),
          };
        },
        getAll: async (...refs: Array<{ id: string; path: string }>) =>
          refs.map((ref) => {
            const data = store.get(ref.path);
            return {
              id: ref.id,
              exists: data !== undefined,
              data: () => (data ? { ...data } : undefined),
            };
          }),
        set: (ref: { path: string }, data: Record<string, unknown>) => {
          sets.push({ path: ref.path, data });
          store.set(ref.path, data);
        },
        update: (ref: { path: string }, data: Record<string, unknown>) => {
          updates.push({ path: ref.path, data });
        },
      };
      return fn(tx);
    },
  };

  return {
    mockStore: store,
    writtenSets: sets,
    writtenUpdates: updates,
    resetCounter: () => {
      counter = 1;
    },
    mockDb: dbObj,
  };
});

vi.mock("../config/firebase-admin", () => ({
  db: mockDb,
  admin: {
    firestore: {
      FieldValue: {
        serverTimestamp: () => "__SERVER_TIMESTAMP__",
        increment: (n: number) => ({ __increment: n }),
        arrayUnion: (v: unknown) => ({ __arrayUnion: v }),
      },
      Timestamp: {
        fromDate: (d: Date) => d,
      },
    },
  },
}));

vi.mock("../utils/circuitBreaker", () => ({
  orderBreaker: {
    execute: async <T>(fn: () => Promise<T>) => fn(),
  },
}));

vi.mock("../utils/transactionTrace", () => ({
  traceTransactionExecution: async <T>(_name: string, fn: () => Promise<T>) => fn(),
}));

import { OrderPlacementService } from "../domains/order/services/orderPlacement.service";

describe("Multi-Vendor Split-Order ACID Placement (2 items Seller 1 + 1 item Seller 2)", () => {
  beforeEach(() => {
    mockStore.clear();
    writtenSets.length = 0;
    writtenUpdates.length = 0;
    resetCounter();

    // Seed two active independent sellers with distinct shipping tariffs to Alger
    mockStore.set("users/seller_1", {
      uid: "seller_1",
      role: "seller",
      status: "active",
      isActive: true,
      shopName: "Boutique Casbah",
      shippingTariffs: { Alger: 500 },
    });
    mockStore.set("users/seller_2", {
      uid: "seller_2",
      role: "seller",
      status: "active",
      isActive: true,
      shopName: "Atelier Oran",
      shippingTariffs: { Alger: 700 },
    });

    // Seed 2 products belonging to Seller 1 and 1 product belonging to Seller 2
    mockStore.set("products/prod_1a", {
      name: "Veste en Cuir",
      price: 3000,
      stock: 10,
      status: "active",
      sellerId: "seller_1",
      category: "mode",
      image: "https://example.com/veste.jpg",
    });
    mockStore.set("products/prod_1b", {
      name: "Chaussure Artisanale",
      price: 2500,
      stock: 8,
      status: "active",
      sellerId: "seller_1",
      category: "mode",
      image: "https://example.com/chaussure.jpg",
    });
    mockStore.set("products/prod_2a", {
      name: "Cafetière Express",
      price: 4000,
      stock: 5,
      status: "active",
      sellerId: "seller_2",
      category: "electromenager",
      image: "https://example.com/cafetiere.jpg",
    });
  });

  it("splits 2 products from Seller 1 + 1 product from Seller 2 into 2 isolated vendor parcels atomically", async () => {
    const result = await OrderPlacementService.executeOrderPlacement({
      cart: [
        { id: "prod_1a", quantity: 1, priceSeen: 3000 },
        { id: "prod_1b", quantity: 1, priceSeen: 2500 },
        { id: "prod_2a", quantity: 1, priceSeen: 4000 },
      ],
      shippingAddress: {
        fullName: "Amine Benali",
        email: "amine@example.dz",
        phone: "0550123456",
        wilaya: "Alger",
        commune: "Hydra",
        address: "Rue Didouche Mourad",
      },
      deliveryMethod: "domicile",
      userId: "buyer_123",
      isGuest: false,
      guestRecoveryToken: null,
      guestTokenHash: null,
    });

    // 1. Two independent parcels returned to the buyer
    expect(result.alreadyProcessed).toBe(false);
    expect(result.parcelCount).toBe(2);
    expect(result.subOrders).toHaveLength(2);
    expect(result.parentOrderId).toBeTruthy();

    const parcel1 = result.subOrders[0];
    const parcel2 = result.subOrders[1];

    // 2. Parcel 1: strictly Seller 1's 2 items & own shipping
    expect(parcel1.sellerId).toBe("seller_1");
    expect(parcel1.sellerName).toBe("Boutique Casbah");
    expect(parcel1.parcelIndex).toBe(1);
    expect(parcel1.parcelCount).toBe(2);
    expect(parcel1.items).toHaveLength(2);
    expect(parcel1.itemsCount).toBe(2);
    expect(parcel1.subtotal).toBe(5500);
    expect(parcel1.shippingTotal).toBe(500);
    expect(parcel1.total).toBe(6000);
    expect(parcel1.codAmount).toBe(6000);

    // 3. Parcel 2: strictly Seller 2's 1 item & own shipping
    expect(parcel2.sellerId).toBe("seller_2");
    expect(parcel2.sellerName).toBe("Atelier Oran");
    expect(parcel2.parcelIndex).toBe(2);
    expect(parcel2.parcelCount).toBe(2);
    expect(parcel2.items).toHaveLength(1);
    expect(parcel2.itemsCount).toBe(1);
    expect(parcel2.subtotal).toBe(4000);
    expect(parcel2.shippingTotal).toBe(700);
    expect(parcel2.total).toBe(4700);
    expect(parcel2.codAmount).toBe(4700);

    // 4. Grand total equals sum of both parcels (with both independent shipping fees)
    expect(result.total).toBe(10700);
    expect(result.codAmount).toBe(10700);

    // 5. Persisted Firestore sub-orders have strict tenant isolation (zero cross-seller leak)
    const orderWrites: MockDocRecord[] = writtenSets
      .filter((w) => w.path.startsWith("orders/"))
      .map((w) => ({ id: w.path.split("/")[1], collection: "orders", data: w.data }));
    expect(orderWrites).toHaveLength(2);

    const seller1Doc = orderWrites.find((o) => o.data?.sellerId === "seller_1")?.data;
    const seller2Doc = orderWrites.find((o) => o.data?.sellerId === "seller_2")?.data;

    expect(seller1Doc?.sellerIds).toEqual(["seller_1"]);
    expect(seller2Doc?.sellerIds).toEqual(["seller_2"]);
    expect(Object.keys((seller1Doc?.discountBreakdown as Record<string, number>) || {})).toEqual(["seller_1"]);
    expect(Object.keys((seller2Doc?.discountBreakdown as Record<string, number>) || {})).toEqual(["seller_2"]);
    expect(Object.keys((seller1Doc?.shippingBreakdown as Record<string, number>) || {})).toEqual(["seller_1"]);
    expect(Object.keys((seller2Doc?.shippingBreakdown as Record<string, number>) || {})).toEqual(["seller_2"]);

    // 6. All 3 product stocks were decremented atomically in the transaction
    expect(writtenUpdates).toHaveLength(3);
    const updatedStocks = new Map(writtenUpdates.map((u) => [u.path, u.data.stock]));
    expect(updatedStocks.get("products/prod_1a")).toBe(9);
    expect(updatedStocks.get("products/prod_1b")).toBe(7);
    expect(updatedStocks.get("products/prod_2a")).toBe(4);

    // 7. Seller email/notification payloads are strictly isolated per vendor
    expect(result.subOrdersForEmail).toHaveLength(2);
    expect(result.subOrdersForEmail[0].sellerId).toBe("seller_1");
    expect(result.subOrdersForEmail[0].items).toHaveLength(2);
    expect(result.subOrdersForEmail[0].total).toBe(6000);
    expect(result.subOrdersForEmail[1].sellerId).toBe("seller_2");
    expect(result.subOrdersForEmail[1].items).toHaveLength(1);
    expect(result.subOrdersForEmail[1].total).toBe(4700);
  });
});
