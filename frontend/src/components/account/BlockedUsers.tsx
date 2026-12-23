import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getBlockedUsers, unblockUser } from "../../api/userApi";
import { useToast } from "../../context/ToastContext";
import type { BlockedUser } from "../../types/user";
import { getApiErrorMessage } from "../../utils/error";

/** Hidden while nobody is blocked. */
export default function BlockedUsers() {
  const { t } = useTranslation();
  const { show } = useToast();
  const [people, setPeople] = useState<BlockedUser[]>([]);

  useEffect(() => {
    getBlockedUsers().then(setPeople).catch(() => {});
  }, []);

  async function handleUnblock(id: string) {
    try {
      await unblockUser(id);
      setPeople((current) => current.filter((person) => person.id !== id));
    } catch (error) {
      show(getApiErrorMessage(error), "error");
    }
  }

  if (people.length === 0) return null;

  return (
    <section className="border-t border-[var(--border)] pt-8">
      <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">{t("accountPage.blocked.title")}</h2>
      <p className="mt-1 text-[0.9375rem] text-[var(--text-secondary)]">{t("accountPage.blocked.description")}</p>
      <ul className="mt-4 max-w-md divide-y divide-[var(--border)]">
        {people.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-4 py-2.5">
            <span className="min-w-0 truncate text-[var(--text-primary)]">{person.fullName}</span>
            <button
              type="button"
              onClick={() => void handleUnblock(person.id)}
              aria-label={`${t("chatPage.unblock")} ${person.fullName}`}
              className="shrink-0 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              {t("chatPage.unblock")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
