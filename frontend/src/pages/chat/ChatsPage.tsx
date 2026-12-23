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
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("nav.messages")} />

      <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
        {chats.map((chat) => (
          <li key={chat.id}>
            <LLink
              to={`/chats/${chat.id}`}
              className="flex items-start gap-4 px-4 py-4 hover:bg-[var(--bg-surface)] focus-visible:shadow-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-5"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)]"
              >
                {chat.otherUserFullName.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold text-[var(--text-primary)]">{chat.otherUserFullName}</span>
                  <span className="shrink-0 text-sm text-[var(--text-secondary)]">
                    {formatRelativeTime(chat.lastMessageAt ?? chat.createdAt)}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-sm text-[var(--text-secondary)]">{chat.itemPostTitle}</span>
                {chat.claim && (
                  <span className="mt-0.5 block text-sm font-medium text-[var(--text-primary)]">
                    {t(`claim.status.${chat.claim.status}`)}
                  </span>
                )}
                <span className="mt-1.5 flex items-center justify-between gap-3">
                  <span
                    className={`truncate text-[0.9375rem] text-[var(--text-primary)] ${
                      chat.unreadCount > 0 ? "font-semibold" : ""
                    }`}
                  >
                    {chat.lastMessage ?? t("chatsPage.noMessages")}
                  </span>
                  {chat.unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-xs font-semibold text-white">
                      {chat.unreadCount}
                    </span>
                  )}
                </span>
              </span>
            </LLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
