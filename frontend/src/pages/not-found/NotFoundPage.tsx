import { useTranslation } from "react-i18next";
import { LLink } from "../../components/common/LLink";

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <meta name="robots" content="noindex" />
      <h1 className="text-4xl font-bold tracking-tight text-[var(--text-primary)]" style={{ fontFamily: "var(--font-display)" }}>
        {t("notFoundPage.title")}
      </h1>
      <p className="mt-4 text-base leading-7 text-[var(--text-secondary)]">{t("notFoundPage.description")}</p>
      <LLink
        to="/"
        className="mt-8 inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
      >
        {t("notFoundPage.action")}
      </LLink>
    </section>
  );
}
