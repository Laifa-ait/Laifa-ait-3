import React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, MessageSquare, RefreshCw } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { ConversationDocument } from "../../../types/messaging";
import { useArtisanInbox } from "../../../hooks/useArtisanInbox";
import { InboxMessageThread } from "./InboxMessageThread";

interface ArtisanIntegratedInboxProps {
  initialConversationId?: string | null;
  emptySubtitle?: string;
}

export const ArtisanIntegratedInbox: React.FC<ArtisanIntegratedInboxProps> = ({
  initialConversationId,
  emptySubtitle,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const uid = currentUser?.uid || "";
  const inbox = useArtisanInbox(uid, initialConversationId);

  const selectedConv = inbox.conversations.find((c) => c.id === inbox.selectedId) || null;
  const resolvedEmptySubtitle = emptySubtitle || t("oa.inbox.default_empty_desc");

  const getPeerName = (conv: ConversationDocument): string => {
    const peerId = conv.participants.find((p) => p !== uid);
    return (peerId && conv.participantDetails?.[peerId]?.displayName) || t("oa.inbox.peer_default");
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await inbox.sendMessage();
  };

  if (inbox.loadingList && inbox.conversations.length === 0) {
    return (
      <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-12 text-center">
        <RefreshCw className="w-5 h-5 animate-spin text-[var(--oa-accent)] mx-auto" />
      </div>
    );
  }

  if (inbox.conversations.length === 0) {
    return (
      <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-12 text-center space-y-3">
        <div className="w-11 h-11 rounded-lg bg-[var(--oa-surface-subtle)] text-[var(--oa-ink)] flex items-center justify-center mx-auto">
          <MessageSquare className="w-5 h-5" />
        </div>
        <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
          {t("oa.inbox.empty_active_title")}
        </h3>
        <p className="text-xs sm:text-sm text-[var(--oa-ink-muted)] max-w-md mx-auto">
          {resolvedEmptySubtitle}
        </p>
        {inbox.loadError && (
          <div className="inline-flex items-center gap-2 mt-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{inbox.loadError}</span>
            <button
              type="button"
              onClick={() => inbox.loadConversations(false)}
              className="underline font-semibold cursor-pointer"
            >
              {t("oa.quotes.retry")}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border-strong)] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
      <div className={`md:col-span-4 border-e border-[var(--oa-border)] flex flex-col ${selectedConv ? "hidden md:flex" : "flex"}`}>
        <div className="p-3.5 border-b border-[var(--oa-border)] flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--oa-ink)] tabular-nums">
            {t("oa.inbox.discussions_count", { count: inbox.conversations.length })}
          </span>
          <button
            type="button"
            onClick={() => inbox.loadConversations(false)}
            className="p-1.5 rounded-lg hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-muted)] cursor-pointer"
            title={t("oa.quotes.refresh_btn")}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${inbox.loadingList ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="divide-y divide-[var(--oa-border)] overflow-y-auto flex-1">
          {inbox.conversations.map((conv) => {
            const unread = conv.participantDetails?.[uid]?.unreadCount || 0;
            const active = conv.id === inbox.selectedId;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => inbox.setSelectedId(conv.id)}
                className={`w-full text-start p-3.5 transition-colors cursor-pointer ${
                  active ? "bg-[var(--oa-accent-tint)]" : "hover:bg-[var(--oa-canvas)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--oa-ink)] truncate">
                    {getPeerName(conv)}
                  </span>
                  {unread > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--oa-accent)] text-white text-[10px] font-semibold tabular-nums">
                      {unread}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium text-[var(--oa-accent)] truncate mt-0.5">
                  {conv.context?.referenceTitle || t("oa.quotes.default_title")}
                </p>
                {conv.lastMessage?.text && (
                  <p className="text-[11px] text-[var(--oa-ink-muted)] line-clamp-1 mt-1">
                    {conv.lastMessage.text}
                  </p>
                )}
              </button>
            );
          })}

          {inbox.hasMoreConversations && (
            <div className="p-3 text-center">
              <button
                type="button"
                disabled={inbox.loadingMoreConvs}
                onClick={inbox.loadMoreConversations}
                className="text-xs font-semibold text-[var(--oa-accent)] hover:underline disabled:opacity-50 cursor-pointer"
              >
                {inbox.loadingMoreConvs ? t("oa.inbox.loading") : t("oa.inbox.load_more")}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className={`md:col-span-8 flex flex-col bg-[var(--oa-canvas)]/60 ${selectedConv ? "flex" : "hidden md:flex"}`}>
        <InboxMessageThread
          conversation={selectedConv}
          peerName={selectedConv ? getPeerName(selectedConv) : ""}
          currentUid={uid}
          messages={inbox.messages}
          hasMoreMessages={inbox.hasMoreMessages}
          loadingOlderMessages={inbox.loadingOlderMessages}
          draft={inbox.draft}
          loadingMessages={inbox.loadingMessages}
          sending={inbox.sending}
          sendError={inbox.sendError || inbox.loadError}
          onDraftChange={inbox.setDraft}
          onSend={handleSend}
          onRetrySend={inbox.sendMessage}
          onLoadOlderMessages={inbox.loadOlderMessages}
          onBackMobile={() => inbox.setSelectedId(null)}
          onRefresh={() => selectedConv && inbox.loadMessages(selectedConv.id, false)}
        />
      </div>
    </div>
  );
};
