import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs";
import path from "path";

const mockOrders = new Map<string, Record<string, unknown>>();
const mockOrderUpdates: Array<{ id: string; payload: Record<string, unknown> }> = [];

vi.mock("../config/firebase-admin", () => {
  const makeDocRef = (col: string, id: string) => ({
    id,
    path: `${col}/${id}`,
    collection: (subCol: string) => ({
      doc: (subId = "auto_log_id") => ({ id: subId, path: `${col}/${id}/${subCol}/${subId}` }),
    }),
  });

  const dbMock = {
    collection: (col: string) => ({
      doc: (id = "auto_doc_id") => makeDocRef(col, id),
    }),
    runTransaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const tx = {
        get: async (ref: { id: string }) => {
          const data = mockOrders.get(ref.id);
          return { id: ref.id, exists: Boolean(data), data: () => data };
        },
        getAll: async (...refs: Array<{ id: string }>) =>
          refs.map((r) => ({ id: r.id, exists: false, data: () => undefined })),
        update: (ref: { id: string }, payload: Record<string, unknown>) => {
          mockOrderUpdates.push({ id: ref.id, payload });
        },
        set: () => {},
      };
      return fn(tx);
    },
  };

  return {
    db: dbMock,
    admin: {
      firestore: {
        FieldValue: {
          serverTimestamp: () => "SERVER_TIMESTAMP",
        },
      },
    },
  };
});

import { OrderStatusService, BusinessError } from "../domains/order/services/orderStatus.service";

describe("H-7 Escrow & Buyer Confirmation Security (Rules + Transactional Service)", () => {
  beforeEach(() => {
    mockOrders.clear();
    mockOrderUpdates.length = 0;
  });

  it("blocks seller client SDK writes to confirmedByBuyer and settlement fields in firestore.rules", () => {
    const rules = fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");
    const ordersBlockStart = rules.indexOf("match /orders/{orderId}");
    const withdrawalsStart = rules.indexOf("match /withdrawals/{id}");
    expect(ordersBlockStart).toBeGreaterThan(-1);
    expect(withdrawalsStart).toBeGreaterThan(ordersBlockStart);

    const ordersBlock = rules.slice(ordersBlockStart, withdrawalsStart);
    const forbiddenFields = [
      "confirmedByBuyer",
      "confirmedByBuyerAt",
      "deliveryPhoto",
      "payoutAmount",
      "sellerEarned",
      "commissionAmount",
      "commissionRateApplied",
      "escrowReleasedAt",
      "disputeStatus",
    ];
    for (const field of forbiddenFields) {
      expect(ordersBlock, `Missing immutable order rule for ${field}`).toContain(`'${field}'`);
    }

    // Verify append-only buyer confirmations sub-collection exists
    expect(ordersBlock).toContain("match /confirmations/{uid}");
    expect(ordersBlock).toContain("request.auth.uid == uid");
    expect(ordersBlock).toContain("allow update, delete: if false;");
  });

  it("rejects seller attempt to mark shipped order as delivered without buyer confirmation (403)", async () => {
    mockOrders.set("ord_escrow_01", {
      status: "shipped",
      sellerId: "seller_01",
      sellerIds: ["seller_01"],
      userId: "buyer_01",
      subtotal: 10_000,
      total: 10_000,
      confirmedByBuyer: false,
      commissionRateApplied: 0.1,
    });

    await expect(
      OrderStatusService.updateOrderStatus({
        orderIds: ["ord_escrow_01"],
        status: "delivered",
        sellerId: "seller_01",
        isUserAdmin: false,
        authUid: "seller_01",
      })
    ).rejects.toThrow(BusinessError);

    expect(mockOrderUpdates.length).toBe(0);
  });

  it("allows delivered payout transition when confirmedByBuyer === true and normalizes percentage commission rate", async () => {
    mockOrders.set("ord_escrow_02", {
      status: "shipped",
      sellerId: "seller_01",
      sellerIds: ["seller_01"],
      userId: "buyer_01",
      subtotal: 10_000,
      total: 10_000,
      confirmedByBuyer: true,
      commissionRateApplied: 5, // legacy percentage stored as 5 (= 5%)
    });

    await OrderStatusService.updateOrderStatus({
      orderIds: ["ord_escrow_02"],
      status: "delivered",
      sellerId: "seller_01",
      isUserAdmin: false,
      authUid: "seller_01",
    });

    expect(mockOrderUpdates.length).toBe(1);
    const update = mockOrderUpdates[0].payload;
    expect(update.status).toBe("delivered");
    expect(update.commissionRateApplied).toBe(0.05);
    expect(update.commissionAmount).toBe(500);
    expect(update.sellerEarned).toBe(9_500);
    expect(update.payoutAmount).toBe(9_500);
    expect(update.escrowStatus).toBe("released");
    expect(update.paymentStatus).toBe("paid");
  });

  it("allows admin override to deliver while keeping escrow held when buyer has not confirmed", async () => {
    mockOrders.set("ord_escrow_03", {
      status: "in_transit",
      sellerId: "seller_01",
      sellerIds: ["seller_01"],
      userId: "buyer_01",
      subtotal: 8_000,
      total: 8_000,
      confirmedByBuyer: false,
      commissionRateApplied: 0.1,
    });

    await OrderStatusService.updateOrderStatus({
      orderIds: ["ord_escrow_03"],
      status: "delivered",
      sellerId: "admin_01",
      isUserAdmin: true,
      authUid: "admin_01",
    });

    expect(mockOrderUpdates.length).toBe(1);
    expect(mockOrderUpdates[0].payload.escrowStatus).toBe("held");
    expect(mockOrderUpdates[0].payload.sellerEarned).toBe(7_200);
  });
});
