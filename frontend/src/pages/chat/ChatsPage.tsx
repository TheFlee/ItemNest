import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getUserChats } from "../../api/chatApi";
import { LLink } from "../../components/common/LLink";
import ActionLink from "../../components/common/ActionLink";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import { useAuth } from "../../context/AuthContext";
import { useLangNavigate } from "../../hooks/useLangPath";
import type { ChatItem } from "../../types/chat";
import { getApiErrorMessage } from "../../utils/error";
import { formatRelativeTime } from "../../utils/format";

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + "…" : text;
}

export default function ChatsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useLangNavigate();

  const [chats, setChats] = useState<ChatItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    async function loadChats() {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const data = await getUserChats();
        setChats(data);
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadChats();
  }, [user]);

  if (isLoading) {
    return <PageState isLoading />;
  }

  if (errorMessage) {
    return <PageState errorMessage={errorMessage} />;
  }

  if (chats.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("nav.messages")} />
        <PageState
          isEmpty
          emptyMessage={t("chatsPage.empty")}
          action={<ActionLink to="/">{t("chatsPage.browsePosts")}</ActionLink>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("nav.messages")} />

      <section className="grid gap-3">
        {chats.map((chat) => (
          <article
            key={chat.id}
            role="button"
            tabIndex={0}
            onClick={() => navigate(`/chats/${chat.id}`)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") navigate(`/chats/${chat.id}`);
            }}
            className="cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-sm transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-surface)]"
          >
            <div className="flex items-start justify-between gap-4">
              {/* Left: user + post + message */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-base font-semibold text-[var(--text-primary)]">
                    {chat.otherUserFullName}
                  </p>
                  {chat.unreadCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">
                      {chat.unreadCount}
                    </span>
                  )}
                </div>

                {/* Post title link — stops propagation so clicking it doesn't open the chat */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="mt-1"
                >
                  <LLink
                    to={`/posts/${chat.itemPostSlug}`}
                    className="text-sm text-[var(--accent)] hover:underline"
                  >
                    {chat.itemPostTitle}
                  </LLink>
                </div>

                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {chat.lastMessage
                    ? truncate(chat.lastMessage, 60)
                    : t("chatsPage.noMessages")}
                </p>
              </div>

              {/* Right: timestamp */}
              <div className="shrink-0 text-right">
                <p className="text-xs text-[var(--text-secondary)]">
                  {formatRelativeTime(chat.lastMessageAt ?? chat.createdAt)}
                </p>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
