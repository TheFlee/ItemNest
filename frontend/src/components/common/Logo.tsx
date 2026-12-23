import { useTranslation } from "react-i18next";

/** An item resting in a nest. The same drawing is used in public/favicon.svg. */
export default function Logo() {
  const { t } = useTranslation();

  return (
    <span className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="var(--accent)" />
        <circle cx="32" cy="24" r="8" fill="#fff" />
        <path d="M14 31a18 18 0 0 0 36 0" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <span className="text-xl font-semibold tracking-tight">{t("brand.name")}</span>
    </span>
  );
}
