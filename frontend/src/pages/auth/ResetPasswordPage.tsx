import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { resetPassword } from "../../api/authApi";
import { LLink } from "../../components/common/LLink";
import FormInput from "../../components/forms/FormInput";
import { useAuth } from "../../context/AuthContext";
import { useLangNavigate } from "../../hooks/useLangPath";
import { getApiErrorMessage } from "../../utils/error";
import { MIN_PASSWORD_LENGTH } from "../../utils/password";

/** Opened from the password reset email. The email and token come after the #, so no server logs them. */
export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useLangNavigate();
  const { login } = useAuth();
  const { hash } = useLocation();
  const link = new URLSearchParams(hash.slice(1));
  const email = link.get("email");
  const token = link.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email || !token) return;

    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(t("auth.register.passwordTooShort", { count: MIN_PASSWORD_LENGTH }));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage(t("auth.register.passwordMismatch"));
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await resetPassword({ email, token, newPassword: password });
      await login({ email, password });
      navigate("/", { replace: true });
    } catch (error: any) {
      setErrorMessage(getApiErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-[var(--text-primary)]" style={{ fontFamily: "var(--font-display)" }}>
        {t("auth.reset.title")}
      </h1>

      {!email || !token ? (
        <p className="mt-3 text-base leading-7 text-[var(--text-primary)]">{t("auth.reset.brokenLink")}</p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-6 break-words text-[var(--text-secondary)]">
            {t("auth.reset.description", { email, interpolation: { escapeValue: false } })}
          </p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <FormInput
              label={t("auth.reset.newPassword")}
              type="password"
              value={password}
              onChange={setPassword}
              hint={t("auth.register.passwordHint", { count: MIN_PASSWORD_LENGTH })}
              required
            />
            <FormInput
              label={t("auth.reset.confirmPassword")}
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              required
            />
            {errorMessage && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t(isSubmitting ? "common.saving" : "auth.reset.submit")}
            </button>
          </form>
        </>
      )}

      <p className="mt-6 text-sm">
        <LLink to="/forgot-password" className="font-semibold text-[var(--text-primary)] hover:underline">
          {t("auth.reset.newLink")}
        </LLink>
      </p>
    </div>
  );
}
