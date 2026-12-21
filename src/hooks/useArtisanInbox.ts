import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { messagingApi } from "../services/messagingApi";
import { ChatMessageDocument, ConversationDocument } from "../types/messaging";
import { localizeArtisanError } from "../utils/artisanI18n";
import { safeLogger } from "../utils/logger";

const CONVERSATION_PAGE_SIZE = 40;
const MESSAGE_PAGE_SIZE = 50;
const AUTO_SYNC_INTERVAL_MS = 12000;

function mergeMessagesChronologically(
  existing: ChatMessageDocument[],
  incoming: ChatMessageDocument[]
): ChatMessageDocument[] {
  const byId = new Map<string, ChatMessageDocument>();
  for (const msg of existing) byId.set(msg.id, msg);
  for (const msg of incoming) byId.set(msg.id, msg);
  return Array.from(byId.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function mergeConversationsByRecency(
  existing: ConversationDocument[],
  incoming: ConversationDocument[]
): ConversationDocument[] {
  const byId = new Map<string, ConversationDocument>();
  for (const conv of existing) byId.set(conv.id, conv);
  for (const conv of incoming) byId.set(conv.id, conv);
  return Array.from(byId.values()).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export function useArtisanInbox(uid: string, initialConversationId?: string | null) {
  const { t, i18n } = useTranslation();
  const [conversations, setConversations] = useState<ConversationDocument[]>([]);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<ChatMessageDocument[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMoreConvs, setLoadingMoreConvs] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;

  const loadConversations = useCallback(
    async (silent = false) => {
      if (!uid) return;
      if (!silent) setLoadingList(true);
      try {
        const res = await messagingApi.listConversations({
          limit: CONVERSATION_PAGE_SIZE,
          type: "BRICOLAGE_QUOTE",
        });
        const fetched = (res?.data || []).filter((c) => c.type === "BRICOLAGE_QUOTE");
        setConversations((prev) => (silent ? mergeConversationsByRecency(prev, fetched) : fetched));
        setHasMoreConversations(Boolean(res?.hasMore));
        setLoadError(null);

        const currentSelected = selectedIdRef.current;
        if (initialConversationId && fetched.some((c) => c.id === initialConversationId)) {
          setSelectedId(initialConversationId);
        } else if (!currentSelected && fetched.length > 0) {
          setSelectedId(fetched[0].id);
        }
      } catch {
        if (!silent) setLoadError(t("oa.inbox.err_load_convs"));
      } finally {
        if (!silent) setLoadingList(false);
      }
    },
    [uid, initialConversationId, t]
  );

  const loadMoreConversations = useCallback(async () => {
    if (!uid || loadingMoreConvs || !hasMoreConversations || conversations.length === 0) return;
    const lastUpdated = conversations[conversations.length - 1]?.updatedAt;
    if (!lastUpdated) return;

    setLoadingMoreConvs(true);
    try {
      const res = await messagingApi.listConversations({
        limit: CONVERSATION_PAGE_SIZE,
        type: "BRICOLAGE_QUOTE",
        before: lastUpdated,
      });
      const fetched = (res?.data || []).filter((c) => c.type === "BRICOLAGE_QUOTE");
      setConversations((prev) => mergeConversationsByRecency(prev, fetched));
      setHasMoreConversations(Boolean(res?.hasMore));
    } catch {
      setLoadError(t("oa.inbox.err_load_more"));
    } finally {
      setLoadingMoreConvs(false);
    }
  }, [uid, loadingMoreConvs, hasMoreConversations, conversations, t]);

  const loadMessages = useCallback(
    async (convId: string, silent = false) => {
      if (!silent) {
        setLoadingMessages(true);
        setSendError(null);
      }
      try {
        const res = await messagingApi.listMessages(convId, { limit: MESSAGE_PAGE_SIZE });
        const fetched = [...(res?.data || [])].reverse();
        if (selectedIdRef.current !== convId) return;

        setMessages((prev) => (silent ? mergeMessagesChronologically(prev, fetched) : fetched));
        if (!silent) setHasMoreMessages(Boolean(res?.hasMore));
        setLoadError(null);

        messagingApi.markConversationRead(convId).catch((err: unknown) => {
          safeLogger.debug("[useArtisanInbox] Failed to mark conversation as read", {
            convId,
            err: err instanceof Error ? err.message : String(err),
          });
        });
        setConversations((prev) =>
          prev.map((c) =>
            c.id !== convId || !c.participantDetails?.[uid]
              ? c
              : {
                  ...c,
                  participantDetails: {
                    ...c.participantDetails,
                    [uid]: { ...c.participantDetails[uid], unreadCount: 0 },
                  },
                }
          )
        );
      } catch {
        if (!silent) setLoadError(t("oa.inbox.err_load_msgs"));
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [uid, t]
  );

  const loadOlderMessages = useCallback(async () => {
    const convId = selectedIdRef.current;
    if (!convId || loadingOlderMessages || !hasMoreMessages || messages.length === 0) return;
    const oldestCreatedAt = messages[0]?.createdAt;
    if (!oldestCreatedAt) return;

    setLoadingOlderMessages(true);
    try {
      const res = await messagingApi.listMessages(convId, {
        limit: MESSAGE_PAGE_SIZE,
        before: oldestCreatedAt,
      });
      const older = [...(res?.data || [])].reverse();
      if (selectedIdRef.current !== convId) return;

      setMessages((prev) => mergeMessagesChronologically(older, prev));
      setHasMoreMessages(Boolean(res?.hasMore));
    } catch {
      setLoadError(t("oa.inbox.err_load_older"));
    } finally {
      setLoadingOlderMessages(false);
    }
  }, [loadingOlderMessages, hasMoreMessages, messages, t]);

  const sendMessage = useCallback(async () => {
    const convId = selectedIdRef.current;
    const text = draft.trim();
    if (!convId || !text || sending) return;

    setSending(true);
    setSendError(null);
    try {
      const res = await messagingApi.sendMessage(convId, { text });
      if (!res?.success || !res.data) {
        setSendError(t("oa.inbox.err_send_save"));
        return;
      }

      const savedMsg = res.data;
      setMessages((prev) => mergeMessagesChronologically(prev, [savedMsg]));
      setDraft("");
      setConversations((prev) =>
        mergeConversationsByRecency(
          prev,
          prev
            .filter((c) => c.id === convId)
            .map((c) => ({
              ...c,
              lastMessage: {
                text: savedMsg.text,
                senderId: savedMsg.senderId,
                sentAt: savedMsg.createdAt,
                isSystem: false,
              },
              updatedAt: savedMsg.createdAt,
            }))
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? localizeArtisanError(err.message, i18n.language) : "";
      setSendError(msg || t("oa.inbox.err_send_net"));
    } finally {
      setSending(false);
    }
  }, [draft, sending, t, i18n.language]);

  useEffect(() => {
    loadConversations(false);
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId) {
      setMessages([]);
      setHasMoreMessages(false);
      loadMessages(selectedId, false);
    }
  }, [selectedId, loadMessages]);

  useEffect(() => {
    if (!uid) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      loadConversations(true);
      if (selectedIdRef.current) loadMessages(selectedIdRef.current, true);
    }, AUTO_SYNC_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [uid, loadConversations, loadMessages]);

  return {
    conversations, hasMoreConversations, selectedId, setSelectedId,
    messages, hasMoreMessages, draft, setDraft,
    loadingList, loadingMoreConvs, loadingMessages, loadingOlderMessages,
    sending, sendError, loadError,
    loadConversations, loadMoreConversations, loadMessages, loadOlderMessages, sendMessage,
  };
}
