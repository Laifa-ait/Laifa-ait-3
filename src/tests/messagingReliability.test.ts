import { describe, it, expect, vi, beforeEach } from "vitest";
import { MessagingService } from "../domains/messaging/services/MessagingService";

interface FakeDocSnap {
  exists: boolean;
  id: string;
  data: () => Record<string, unknown> | undefined;
}

const txSetSpy = vi.fn();
const txUpdateSpy = vi.fn();
const runTransactionSpy = vi.fn();

const docMap = new Map<string, Record<string, unknown>>();
let existingConversationsDocs: FakeDocSnap[] = [];
let listConversationsQueryBehavior: "normal" | "missing_index" = "normal";
let listConversationsSource: Array<{ id: string; data: Record<string, unknown> }> = [];

function makeDocRef(path: string, id: string) {
  return {
    id,
    path,
    get: vi.fn(async () => {
      const data = docMap.get(path);
      return {
        exists: Boolean(data),
        id,
        data: () => data,
      };
    }),
    collection: vi.fn((subName: string) => ({
      doc: vi.fn((subId?: string) => {
        const resolvedId = subId || "msg_generated_001";
        return makeDocRef(`${path}/${subName}/${resolvedId}`, resolvedId);
      }),
    })),
  };
}

function makeQueryBuilder(name: string, filters: Array<{ field: string; val: unknown }>) {
  const builder = {
    where: vi.fn((field: string, _op: string, val: unknown) =>
      makeQueryBuilder(name, [...filters, { field, val }])
    ),
    orderBy: vi.fn(() => builder),
    limit: vi.fn(() => builder),
    startAfter: vi.fn(() => builder),
    get: vi.fn(async () => {
      if (name === "conversations") {
        const hasTypeFilter = filters.some((f) => f.field === "type");
        const hasParticipantsEq = filters.some((f) => f.field === "participants" && Array.isArray(f.val));
        if (hasParticipantsEq) {
          return { docs: existingConversationsDocs };
        }
        if (hasTypeFilter && listConversationsQueryBehavior === "missing_index") {
          throw new Error("9 FAILED_PRECONDITION: The query requires an index.");
        }
        const typeVal = filters.find((f) => f.field === "type")?.val;
        const docs = listConversationsSource
          .filter((item) => (!typeVal ? true : item.data.type === typeVal))
          .map((item) => ({ id: item.id, exists: true, data: () => item.data }));
        return { docs };
      }
      return { docs: [] };
    }),
  };
  return builder;
}

vi.mock("../config/firebase-admin", () => {
  const mockDb = {
    collection: vi.fn((name: string) => ({
      doc: vi.fn((id?: string) => {
        const resolvedId = id || "conv_generated_001";
        return makeDocRef(`${name}/${resolvedId}`, resolvedId);
      }),
      where: vi.fn((field: string, _op: string, val: unknown) =>
        makeQueryBuilder(name, [{ field, val }])
      ),
    })),
    runTransaction: vi.fn(async (cb: (tx: { set: typeof txSetSpy; update: typeof txUpdateSpy }) => Promise<unknown>) => {
      runTransactionSpy();
      return cb({ set: txSetSpy, update: txUpdateSpy });
    }),
  };

  return {
    admin: {
      firestore: {
        FieldValue: {
          serverTimestamp: vi.fn(() => "SERVER_TS"),
          increment: vi.fn((n: number) => ({ __increment: n })),
        },
      },
    },
    db: mockDb,
  };
});

vi.mock("../domains/notifications/services/PushNotificationService", () => ({
  PushNotificationService: {
    sendMessagingPush: vi.fn().mockResolvedValue(undefined),
  },
}));

describe("Zero-Loss Artisan Messaging Reliability Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    docMap.clear();
    existingConversationsDocs = [];
    listConversationsQueryBehavior = "normal";
    listConversationsSource = [];
  });

  it("creates new BRICOLAGE_QUOTE conversation, initial message, and quote link atomically with exact unreadCount=1", async () => {
    docMap.set("artisan_quote_requests/quote_1", {
      clientId: "client_uid",
      artisanId: "artisan_profile_1",
      artisanUserId: "artisan_uid",
      offerTitle: "Installation bâtiment",
    });
    docMap.set("users/client_uid", { displayName: "Client Test", role: "buyer" });
    docMap.set("users/artisan_uid", { displayName: "Artisan Pro", role: "seller" });

    const res = await MessagingService.initiateConversation("client_uid", {
      type: "BRICOLAGE_QUOTE",
      recipientId: "artisan_uid",
      context: { quoteRequestId: "quote_1" },
      initialMessage: "Bonjour, besoin pour une installation bâtiment à Alger Centre.",
    });

    expect(runTransactionSpy).toHaveBeenCalledTimes(1);
    expect(txSetSpy).toHaveBeenCalledTimes(2); // conversation + initial message
    expect(txUpdateSpy).toHaveBeenCalledTimes(1); // atomic conversationId link on quote
    expect(res.conversation.participantDetails["artisan_uid"].unreadCount).toBe(1);
    expect(res.conversation.participantDetails["client_uid"].unreadCount).toBe(0);
    expect(res.conversation.lastMessage?.text).toContain("installation bâtiment");
    expect(res.initialMessage.text).not.toContain("[MOT INTERDIT]");
  });

  it("is idempotent when initiateConversation is re-triggered with the same initial text on an existing linked thread", async () => {
    const text = "Bonjour, besoin d'un devis.";
    docMap.set("artisan_quote_requests/quote_2", {
      clientId: "client_uid",
      artisanId: "artisan_profile_1",
      artisanUserId: "artisan_uid",
      offerTitle: "Plomberie",
      conversationId: "conv_existing_2",
    });
    docMap.set("conversations/conv_existing_2", {
      type: "BRICOLAGE_QUOTE",
      participants: ["artisan_uid", "client_uid"],
      participantDetails: {},
      context: { quoteRequestId: "quote_2", referenceTitle: "Plomberie" },
      lastMessage: { text, senderId: "client_uid", sentAt: "2026-11-23T10:00:00.000Z", isSystem: false },
      isArchived: false,
      isBlocked: false,
      createdAt: "2026-11-23T10:00:00.000Z",
      updatedAt: "2026-11-23T10:00:00.000Z",
    });

    const res = await MessagingService.initiateConversation("client_uid", {
      type: "BRICOLAGE_QUOTE",
      recipientId: "artisan_uid",
      context: { quoteRequestId: "quote_2" },
      initialMessage: text,
    });

    expect(res.conversation.id).toBe("conv_existing_2");
    expect(runTransactionSpy).not.toHaveBeenCalled();
    expect(txSetSpy).not.toHaveBeenCalled();
  });

  it("persists subsequent messages and conversation metadata inside a single ACID transaction", async () => {
    docMap.set("conversations/conv_99", {
      type: "BRICOLAGE_QUOTE",
      participants: ["artisan_uid", "client_uid"],
      participantDetails: {},
      context: { quoteRequestId: "quote_99" },
      isArchived: false,
      isBlocked: false,
      createdAt: "2026-11-23T10:00:00.000Z",
      updatedAt: "2026-11-23T10:00:00.000Z",
    });

    const msg = await MessagingService.sendMessage("artisan_uid", "conv_99", {
      text: "Je peux passer demain à 10h pour le devis.",
    });

    expect(runTransactionSpy).toHaveBeenCalledTimes(1);
    expect(txSetSpy).toHaveBeenCalledTimes(1);
    expect(txUpdateSpy).toHaveBeenCalledTimes(1);
    expect(msg.senderId).toBe("artisan_uid");
    expect(msg.recipientId).toBe("client_uid");
  });

  it("falls back cleanly server-side when filtering BRICOLAGE_QUOTE if composite index is not yet built", async () => {
    listConversationsQueryBehavior = "missing_index";
    listConversationsSource = [
      { id: "c1", data: { type: "ORDER_SUPPORT", updatedAt: "2026-11-23T12:00:00.000Z", participants: ["u1", "u2"] } },
      { id: "c2", data: { type: "BRICOLAGE_QUOTE", updatedAt: "2026-11-23T11:00:00.000Z", participants: ["u1", "u3"] } },
      { id: "c3", data: { type: "REAL_ESTATE_INQUIRY", updatedAt: "2026-11-23T10:00:00.000Z", participants: ["u1", "u4"] } },
    ];

    const res = await MessagingService.listConversations("u1", {
      type: "BRICOLAGE_QUOTE",
      limit: 20,
    });

    expect(res.conversations).toHaveLength(1);
    expect(res.conversations[0].id).toBe("c2");
    expect(res.hasMore).toBe(false);
  });
});
