import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getAdminUsers,
  updateAdminUserBlockStatus,
  updateAdminUserRole,
} from "../../api/userApi";
import FormInput from "../../components/forms/FormInput";
import Stats from "../../components/admin/Stats";
import { LIST, ROW_BUTTON, ROW_BUTTON_DANGER } from "../../components/admin/rowStyles";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import type { AdminUserItem } from "../../types/user";
import { getApiErrorMessage } from "../../utils/error";
import { matchesSearch } from "../../utils/search";
import { formatDate } from "../../utils/format";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const { show } = useToast();
  const { user: currentUser, refreshUser, logout } = useAuth();

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadUsers() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await getAdminUsers();
        setUsers(data);
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadUsers();
  }, []);

  async function handleRoleChange(userId: string, role: string) {
    setErrorMessage("");
    setProcessingId(userId);

    try {
      const updatedUser = await updateAdminUserRole(userId, { role });

      setUsers((prev) =>
        prev.map((user) => (user.id === userId ? updatedUser : user))
      );

      if (currentUser?.id === userId) {
        await refreshUser();
      }

      show(t("adminPages.users.successRoleUpdated"), "success");
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleBlockStatusChange(userId: string, isBlocked: boolean) {
    const confirmationMessage = isBlocked
      ? t("adminPages.users.confirmBlock")
      : t("adminPages.users.confirmUnblock");

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    setErrorMessage("");
    setProcessingId(userId);

    try {
      const updatedUser = await updateAdminUserBlockStatus(userId, { isBlocked });

      setUsers((prev) =>
        prev.map((user) => (user.id === userId ? updatedUser : user))
      );

      if (currentUser?.id === userId && isBlocked) {
        logout();
        return;
      }

      if (currentUser?.id === userId) {
        await refreshUser();
      }

      show(
        isBlocked
          ? t("adminPages.users.successBlocked")
          : t("adminPages.users.successUnblocked"),
        "success"
      );
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  const filteredUsers = useMemo(() => {
    return users.filter((user) => matchesSearch(searchTerm, user.fullName, user.email));
  }, [users, searchTerm]);

  const metrics = useMemo(() => {
    const admins = users.filter((user) => user.roles.includes("Admin")).length;
    const blocked = users.filter((user) => user.isBlocked).length;
    const standardUsers = users.filter((user) => !user.roles.includes("Admin")).length;
    const currentAccountIsAdmin = currentUser?.roles.includes("Admin") ? 1 : 0;

    return {
      total: users.length,
      admins,
      blocked,
      standardUsers,
      currentAccountIsAdmin,
    };
  }, [users, currentUser]);

  if (isLoading || errorMessage || users.length === 0) {
    return (
      <div className="space-y-4">
        <PageState
          isLoading={isLoading}
          errorMessage={errorMessage}
          isEmpty={!isLoading && !errorMessage && users.length === 0}
          emptyMessage={t("adminPages.users.emptyMessage")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t("adminPages.users.title")} />

      <section>
        <Stats
          items={[
            { label: t("adminPages.users.totalUsers"), value: metrics.total },
            { label: t("adminPages.users.admins"), value: metrics.admins },
            { label: t("adminPages.users.standardUsers"), value: metrics.standardUsers },
            { label: t("adminPages.users.blockedUsers"), value: metrics.blocked },
          ]}
        />
      </section>

      <div className="max-w-md">
        <FormInput
          label={t("adminPages.users.searchLabel")}
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder={t("adminPages.users.searchPlaceholder")}
        />
      </div>

      {filteredUsers.length === 0 ? (
        <PageState isEmpty emptyMessage={t("adminPages.users.noMatch")} />
      ) : (
        <ul className={LIST}>
          {filteredUsers.map((user) => {
            const isSelf = currentUser?.id === user.id;
            const isAdmin = user.roles.includes("Admin");
            const isProcessing = processingId === user.id;

            return (
              <li key={user.id} className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                <div className="min-w-0">
                  <h2 className="flex flex-wrap items-baseline gap-x-3 font-semibold text-[var(--text-primary)]">
                    {user.fullName}
                    {isAdmin && (
                      <span className="text-sm font-medium text-[var(--accent)]">{t("adminPages.users.adminBadge")}</span>
                    )}
                    {isSelf && (
                      <span className="text-sm font-normal text-[var(--text-secondary)]">
                        {t("adminPages.users.yourAccount")}
                      </span>
                    )}
                    {user.isBlocked && (
                      <span className="text-sm font-medium text-red-700">{t("adminPages.users.blockedBadge")}</span>
                    )}
                  </h2>
                  <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-[var(--text-secondary)]">
                    <span className="break-all">{user.email}</span>
                    {/* The first admin is created without a join date. */}
                    {new Date(user.createdAt).getFullYear() > 2000 && <span>{formatDate(user.createdAt)}</span>}
                  </p>
                </div>

                {/* Admins cannot lower or block their own account. */}
                {!isSelf && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleRoleChange(user.id, isAdmin ? "User" : "Admin")}
                      disabled={isProcessing}
                      className={ROW_BUTTON}
                    >
                      {t(isAdmin ? "adminPages.users.setAsUser" : "adminPages.users.setAsAdmin")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleBlockStatusChange(user.id, !user.isBlocked)}
                      disabled={isProcessing}
                      className={user.isBlocked ? ROW_BUTTON : ROW_BUTTON_DANGER}
                    >
                      {t(user.isBlocked ? "adminPages.users.unblockUser" : "adminPages.users.blockUser")}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
