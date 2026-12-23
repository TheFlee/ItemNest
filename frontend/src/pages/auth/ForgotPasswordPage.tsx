import { useState } from "react";
import { useTranslation } from "react-i18next";
import { forgotPassword } from "../../api/authApi";
import { LLink } from "../../components/common/LLink";
import FormInput from "../../components/forms/FormInput";
import { getApiErrorMessage } from "../../utils/error";

export default function ForgotPasswordPage() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await forgotPassword({ email: email.trim(), language: i18n.resolvedLanguage ?? "en" });
      setIsSent(true);
    } catch (error: any) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-[var(--text-primary)]" style={{ fontFamily: "var(--font-display)" }}>
        {t(isSent ? "auth.forgot.sentTitle" : "auth.forgot.title")}
      </h1>

      {isSent ? (
        <div role="status" className="mt-3 space-y-3 text-base leading-7 text-[var(--text-primary)]">
          <p>{t("auth.forgot.sent", { email: email.trim(), interpolation: { escapeValue: false } })}</p>
          <p className="text-[var(--text-secondary)]">{t("auth.forgot.spam")}</p>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{t("auth.forgot.description")}</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <FormInput
              label={t("auth.login.email")}
              type="email"
              value={email}
              onChange={setEmail}
              placeholder={t("auth.login.emailPlaceholder")}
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
              {t(isSubmitting ? "auth.forgot.submitting" : "auth.forgot.submit")}
            </button>
          </form>
        </>
      )}

      <p className="mt-6 text-sm">
        <LLink to="/login" className="font-semibold text-[var(--text-primary)] hover:underline">
          {t("auth.forgot.backToLogin")}
        </LLink>
      </p>
    </div>
  );
}
