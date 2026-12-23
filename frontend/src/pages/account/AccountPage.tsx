import { useState } from "react";
import { useTranslation } from "react-i18next";
import BlockedUsers from "../../components/account/BlockedUsers";
import DeleteAccount from "../../components/account/DeleteAccount";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import FormInput from "../../components/forms/FormInput";
import { useAuth } from "../../context/AuthContext";
import { changeMyPassword, updateMyEmail } from "../../api/userApi";
import { formatDate } from "../../utils/format";
import { getApiErrorMessage } from "../../utils/error";
import { useToast } from "../../context/ToastContext";

function getRoleLabel(roles: string[], fallback: string) {
  if (roles.length === 0) {
    return fallback;
  }

  return roles.join(", ");
}

export default function AccountPage() {
  const { t } = useTranslation();
  const { user, isLoading, updateAuth } = useAuth();
  const { show } = useToast();

  const [newEmail, setNewEmail] = useState(user?.email ?? "");
  const [emailCurrentPassword, setEmailCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [emailErrorMessage, setEmailErrorMessage] = useState("");
  const [passwordErrorMessage, setPasswordErrorMessage] = useState("");
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  if (isLoading || !user) {
    return (
      <PageState
        isLoading={isLoading}
        errorMessage=""
        isEmpty={!isLoading && !user}
        emptyMessage={t("accountPage.empty")}
      />
    );
  }

  async function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailErrorMessage("");

    if (!newEmail.trim()) {
      setEmailErrorMessage(t("accountPage.emailSection.requiredNewEmail"));
      return;
    }

    if (!emailCurrentPassword.trim()) {
      setEmailErrorMessage(t("accountPage.emailSection.requiredPassword"));
      return;
    }

    setIsUpdatingEmail(true);

    try {
      const response = await updateMyEmail({
        newEmail: newEmail.trim(),
        currentPassword: emailCurrentPassword,
      });

      await updateAuth(response);
      setNewEmail(response.email);
      setEmailCurrentPassword("");
      show(t("accountPage.emailSection.success"), "success");
    } catch (error: any) {
      setEmailErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsUpdatingEmail(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordErrorMessage("");

    if (!currentPassword.trim()) {
      setPasswordErrorMessage(t("accountPage.passwordSection.requiredCurrentPassword"));
      return;
    }

    if (!newPassword.trim()) {
      setPasswordErrorMessage(t("accountPage.passwordSection.requiredNewPassword"));
      return;
    }

    if (newPassword.length < 6) {
      setPasswordErrorMessage(t("accountPage.passwordSection.minLength"));
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordErrorMessage(t("accountPage.passwordSection.mismatch"));
      return;
    }

    setIsUpdatingPassword(true);

    try {
      const response = await changeMyPassword({
        currentPassword,
        newPassword,
      });

      await updateAuth(response);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      show(t("accountPage.passwordSection.success"), "success");
    } catch (error: any) {
      setPasswordErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t("accountPage.title")} />

      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface)] text-xl font-semibold text-[var(--text-primary)]"
        >
          {user.fullName.charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="text-lg font-semibold text-[var(--text-primary)]">{user.fullName}</p>
          <p className="flex flex-wrap gap-x-4 text-sm text-[var(--text-secondary)]">
            <span className="break-all">{user.email}</span>
            <span>{getRoleLabel(user.roles, t("accountPage.roleMember"))}</span>
            {/* The first admin is created without a join date. */}
            {new Date(user.createdAt).getFullYear() > 2000 && (
              <span>{t("accountPage.cards.memberSince", { date: formatDate(user.createdAt) })}</span>
            )}
            {user.returnedCount > 0 && (
              <span>{t("postDetails.returned.count", { count: user.returnedCount })}</span>
            )}
          </p>
        </div>
      </div>

      <section className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {t("accountPage.emailSection.title")}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {t("accountPage.emailSection.description")}
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleEmailSubmit}>
            <FormInput
              label={t("accountPage.emailSection.newEmail")}
              type="email"
              value={newEmail}
              onChange={setNewEmail}
              placeholder={t("accountPage.emailSection.newEmailPlaceholder")}
              required
            />

            <FormInput
              label={t("accountPage.emailSection.currentPassword")}
              type="password"
              value={emailCurrentPassword}
              onChange={setEmailCurrentPassword}
              placeholder={t("accountPage.emailSection.currentPasswordPlaceholder")}
              required
            />

            {emailErrorMessage && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {emailErrorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isUpdatingEmail}
              className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUpdatingEmail
                ? t("accountPage.emailSection.updating")
                : t("accountPage.emailSection.update")}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {t("accountPage.passwordSection.title")}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {t("accountPage.passwordSection.description")}
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handlePasswordSubmit}>
            <FormInput
              label={t("accountPage.passwordSection.currentPassword")}
              type="password"
              value={currentPassword}
              onChange={setCurrentPassword}
              placeholder={t("accountPage.passwordSection.currentPasswordPlaceholder")}
              required
            />

            <FormInput
              label={t("accountPage.passwordSection.newPassword")}
              type="password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder={t("accountPage.passwordSection.newPasswordPlaceholder")}
              required
            />

            <FormInput
              label={t("accountPage.passwordSection.confirmNewPassword")}
              type="password"
              value={confirmNewPassword}
              onChange={setConfirmNewPassword}
              placeholder={t("accountPage.passwordSection.confirmNewPasswordPlaceholder")}
              required
            />

            {passwordErrorMessage && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {passwordErrorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUpdatingPassword
                ? t("accountPage.passwordSection.updating")
                : t("accountPage.passwordSection.update")}
            </button>
          </form>
        </section>
      </section>

      <BlockedUsers />
      {/* Administrators have to give up their role first. */}
      {!user.roles.includes("Admin") && <DeleteAccount />}
    </div>
  );
}
