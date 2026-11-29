import React, { useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Send, RefreshCw, ShieldCheck, ChevronLeft, AlertCircle, History } from "lucide-react";
import { ChatMessageDocument, ConversationDocument } from "../../../types/messaging";
import { ARTISAN_UI } from "../design/artisanTheme";
import { getArtisanIntlLocale } from "../../../utils/artisanI18n";

interface InboxMessageThreadProps {
  conversation: ConversationDocument | null;
  peerName: string;
  currentUid: string;
  messages: ChatMessageDocument[];
  hasMoreMessages: boolean;
  loadingOlderMessages: boolean;
  draft: string;
  loadingMessages: boolean;
  sending: boolean;
  sendError: string | null;
  onDraftChange: (value: string) => void;
  onSend: (e: React.FormEvent) => void;
  onRetrySend: () => void;
  onLoadOlderMessages: () => void;
  onBackMobile: () => void;
  onRefresh: () => void;
}

export const InboxMessageThread: React.FC<InboxMessageThreadProps> = ({
  conversation,
  peerName,
  currentUid,
  messages,
  hasMoreMessages,
  loadingOlderMessages,
  draft,
  loadingMessages,
  sending,
  sendError,
  onDraftChange,
  onSend,
  onRetrySend,
  onLoadOlderMessages,
  onBackMobile,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const endRef = useRef<HTMLDivElement>(null);
  const lastMessageIdRef = useRef<string | null>(null);
  const latestMessageId = messages.length > 0 ? messages[messages.length - 1].id : null;
  const intlLocale = getArtisanIntlLocale(i18n.language);

  useEffect(() => {
    if (latestMessageId && latestMessageId !== lastMessageIdRef.current) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    lastMessageIdRef.current = latestMessageId;
  }, [latestMessageId]);

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs text-[var(--oa-ink-muted)]">
        {t("oa.inbox.select_prompt")}
      </div>
    );
  }

  return (
    <>
      <div className="bg-[var(--oa-surface)] p-3.5 border-b border-[var(--oa-border)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label={t("oa.inbox.back_list")}
            className="md:hidden p-1.5 rounded-lg hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-secondary)] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--oa-ink)] truncate">{peerName}</p>
            <p className="text-[11px] text-[var(--oa-ink-muted)] truncate">
              {conversation.context?.referenceTitle || t("oa.inbox.thread_default_ref")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="p-1.5 rounded-lg hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-muted)] cursor-pointer"
          title={t("oa.inbox.refresh_messages")}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[410px]">
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--oa-ink-muted)] bg-[var(--oa-surface)] border border-[var(--oa-border)] rounded-lg px-3 py-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
          <span>{t("oa.inbox.security_banner")}</span>
        </div>

        {hasMoreMessages && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={loadingOlderMessages}
              onClick={onLoadOlderMessages}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] hover:border-[var(--oa-accent)] text-[11px] font-semibold text-[var(--oa-ink-secondary)] hover:text-[var(--oa-accent)] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <History className="w-3.5 h-3.5" />
              <span>
                {loadingOlderMessages ? t("oa.inbox.loading") : t("oa.inbox.load_older")}
              </span>
            </button>
          </div>
        )}

        {messages.map((msg) => {
          if (msg.isSystem) {
            return (
              <div key={msg.id} className="flex justify-center">
                <p className="text-[11px] text-[var(--oa-ink-muted)] bg-[var(--oa-surface-subtle)] px-3 py-1.5 rounded-lg text-center max-w-md">
                  {msg.text}
                </p>
              </div>
            );
          }
          const isMine = msg.senderId === currentUid;
          return (
            <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                  isMine
                    ? "bg-[var(--oa-surface-dark)] text-white"
                    : "bg-[var(--oa-surface)] border border-[var(--oa-border)] text-[var(--oa-ink)]"
                }`}
              >
                <p>{msg.text}</p>
                <p
                  className={`text-[10px] mt-1 tabular-nums ${
                    isMine ? "text-white/60" : "text-[var(--oa-ink-muted)]"
                  }`}
                >
                  {new Date(msg.createdAt).toLocaleTimeString(intlLocale, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {sendError && (
        <div className="px-3 py-2 bg-rose-50 border-t border-rose-200 flex items-center justify-between gap-2 text-[11px] text-rose-700">
          <span className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{sendError}</span>
          </span>
          {draft.trim() && (
            <button
              type="button"
              disabled={sending}
              onClick={onRetrySend}
              className="shrink-0 px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
            >
              {t("oa.quotes.retry")}
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={onSend}
        className="bg-[var(--oa-surface)] p-3 border-t border-[var(--oa-border)] flex items-center gap-2"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder={t("oa.inbox.message_placeholder")}
          className="flex-1 h-10 px-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] focus:border-[var(--oa-accent)] focus:bg-[var(--oa-surface)] text-xs text-[var(--oa-ink)] outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className={`${ARTISAN_UI.primaryBtn} h-10 px-4 text-xs disabled:opacity-50`}
        >
          <Send className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>{sending ? t("oa.inbox.sending") : t("oa.inbox.send")}</span>
        </button>
      </form>
    </>
  );
};
