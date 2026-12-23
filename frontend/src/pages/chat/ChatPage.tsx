import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { getUserChats } from "../../api/chatApi";
import { blockUser, unblockUser } from "../../api/userApi";
import { LLink } from "../../components/common/LLink";
import ClaimBar from "../../components/claims/ClaimBar";
import { useToast } from "../../context/ToastContext";
import { useLangNavigate } from "../../hooks/useLangPath";
import { useChat } from "../../hooks/useChat";
import type { ChatItem } from "../../types/chat";
import { getApiErrorMessage } from "../../utils/error";
import { formatTime } from "../../utils/format";

export default function ChatPage() {
  const { t } = useTranslation();
  const { chatId } = useParams<{ chatId: string }>();
  const { user, token } = useAuth();
  const navigate = useLangNavigate();
  const { show } = useToast();

  const { messages, isConnected, sendMessage, changedClaim, setChangedClaim } = useChat(
    chatId ?? "",
    token,
    user?.id
  );

  const [chat, setChat] = useState<ChatItem | null>(null);
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user]);

  // The header names the person and the post. Messages work without it.
  useEffect(() => {
    let isCurrent = true;
    getUserChats()
      .then((chats) => {
        if (isCurrent) setChat(chats.find((item) => item.id === chatId) ?? null);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [chatId]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  async function handleSend() {
    if (!canSend) return;
    setIsSending(true);
    try {
      await sendMessage(content.trim());
      setContent("");
    } catch {
      show(t("chatPage.sendFailed"), "error");
      // The other person may have blocked this chat meanwhile.
      getUserChats()
        .then((chats) => setChat(chats.find((item) => item.id === chatId) ?? null))
        .catch(() => {});
    } finally {
      setIsSending(false);
    }
  }

  async function setBlocked(isBlocked: boolean) {
    if (!chat) return;
    if (isBlocked && !window.confirm(t("chatPage.blockConfirm", { name: chat.otherUserFullName }))) return;

    try {
      await (isBlocked ? blockUser : unblockUser)(chat.otherUserId);
      // After unblocking, the other person's own block may still stand; the server then says so.
      setChat({ ...chat, isBlockedByMe: isBlocked, canMessage: !isBlocked });
    } catch (error) {
      show(getApiErrorMessage(error), "error");
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  const claim = changedClaim ?? chat?.claim;
  const isOverLimit = content.length > 2000;
  const canSend =
    isConnected && content.trim().length > 0 && !isOverLimit && !isSending;

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] min-h-[30rem] max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
      <header className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => navigate("/chats")}
          aria-label={t("chatPage.back")}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
        >
          <ion-icon name="arrow-back-outline" style={{ fontSize: "20px" }} />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-[var(--text-primary)]">
            {chat?.otherUserFullName ?? t("chatPage.title")}
          </h1>
          {chat && (
            <LLink
              to={`/posts/${chat.itemPostSlug}`}
              className="block truncate text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
            >
              {chat.itemPostTitle}
            </LLink>
          )}
        </div>

        {!isConnected && (
          <p role="status" className="shrink-0 text-sm text-[var(--text-secondary)]">
            {t("chatPage.connecting")}
          </p>
        )}

        {chat && !chat.isBlockedByMe && (
          <button
            type="button"
            onClick={() => void setBlocked(true)}
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            {t("chatPage.block")}
          </button>
        )}
      </header>

      {chat && claim && (
        <ClaimBar
          claim={claim}
          otherName={chat.otherUserFullName}
          isClaimant={claim.claimantId === user?.id}
          onChange={setChangedClaim}
        />
      )}

      <p className="border-b border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-secondary)] sm:px-5">
        {t("chatPage.safety")}
      </p>

      <div ref={scrollRef} className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.length === 0 ? (
          <p className="m-auto max-w-xs text-center text-[var(--text-secondary)]">{t("chatPage.empty")}</p>
        ) : (
          messages.map((message) => {
            const isOwn = message.senderId === user?.id;

            return (
              <div
                key={message.id}
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${
                  isOwn
                    ? "self-end rounded-br-md bg-[var(--accent)] text-white"
                    : "self-start rounded-bl-md bg-[var(--bg-surface)] text-[var(--text-primary)]"
                }`}
              >
                <p className="whitespace-pre-wrap text-[0.9375rem] leading-normal [overflow-wrap:anywhere]">
                  {message.content}
                </p>
                <p className={`mt-0.5 text-xs ${isOwn ? "text-right text-white/85" : "text-[var(--text-secondary)]"}`}>
                  {formatTime(message.sentAt)}
                </p>
              </div>
            );
          })
        )}
      </div>

      {chat?.canMessage === false ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-4 text-[0.9375rem] text-[var(--text-primary)] sm:px-5">
          <p role="status">
            {chat.isBlockedByMe
              ? t("chatPage.blockedByMe", { name: chat.otherUserFullName })
              : t("chatPage.cannotWrite")}
          </p>
          {chat.isBlockedByMe && (
            <button
              type="button"
              onClick={() => void setBlocked(false)}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--bg-surface)]"
            >
              {t("chatPage.unblock")}
            </button>
          )}
        </div>
      ) : (
        <div className="border-t border-[var(--border)] p-3 sm:p-4">
          <div className="flex items-end gap-2">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label={t("chatPage.placeholder")}
              aria-invalid={isOverLimit}
              placeholder={t("chatPage.placeholder")}
              rows={1}
              className="field-sizing-content max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-[0.9375rem] outline-none placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] aria-invalid:border-red-600"
            />
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={!canSend}
              aria-label={t("chatPage.send")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--bg-surface)] disabled:text-[var(--text-secondary)]"
            >
              <ion-icon name="send" style={{ fontSize: "18px" }} />
            </button>
          </div>
          {content.length > 1800 && (
            <p className={`mt-1.5 text-right text-xs ${isOverLimit ? "text-red-700" : "text-[var(--text-secondary)]"}`}>
              {content.length}/2000
            </p>
          )}
        </div>
      )}
    </div>
  );
}
