import { useState } from "react";
import { useTranslation } from "react-i18next";
import { deleteMyAccount } from "../../api/userApi";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useLangNavigate } from "../../hooks/useLangPath";
import { getApiErrorMessage } from "../../utils/error";
import FormInput from "../forms/FormInput";

export default function DeleteAccount() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { show } = useToast();
  const navigate = useLangNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage("");
    setIsDeleting(true);
    try {
      await deleteMyAccount(user?.hasPassword ? { currentPassword: confirmation } : { email: confirmation });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
      setIsDeleting(false);
      return;
    }

    show(t("accountPage.delete.done"), "success");
    navigate("/", { replace: true });
    logout();
  }

  function cancel() {
    setIsOpen(false);
    setConfirmation("");
    setErrorMessage("");
  }

  return (
    <section className="border-t border-[var(--border)] pt-8">
      <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">{t("accountPage.delete.title")}</h2>
      <p className="mt-1 max-w-prose text-[0.9375rem] text-[var(--text-secondary)]">{t("accountPage.delete.description")}</p>

      {isOpen ? (
        <form className="mt-5 max-w-md space-y-4" onSubmit={handleSubmit}>
          {user?.hasPassword ? (
            <FormInput
              label={t("accountPage.passwordSection.currentPassword")}
              type="password"
              value={confirmation}
              onChange={setConfirmation}
              required
            />
          ) : (
            <FormInput
              label={t("accountPage.delete.email")}
              type="email"
              value={confirmation}
              onChange={setConfirmation}
              hint={t("accountPage.delete.emailHint", { email: user?.email })}
              required
            />
          )}

          {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isDeleting}
              className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t("accountPage.delete.confirm")}
            </button>
            <button
              type="button"
              onClick={cancel}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              {t("accountPage.delete.cancel")}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="mt-4 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
        >
          {t("accountPage.delete.open")}
        </button>
      )}
    </section>
  );
}
