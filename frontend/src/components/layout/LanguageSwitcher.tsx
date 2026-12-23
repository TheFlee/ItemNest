import { useTranslation } from "react-i18next";
import { useNavigate, useLocation, useParams } from "react-router-dom";

const languageOptions = [
  { value: "en", labelKey: "language.english" },
  { value: "az", labelKey: "language.azerbaijani" },
] as const;

export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { lang } = useParams<{ lang?: string }>();

  const activeLanguage = lang === "az" ? "az" : "en";

  function handleLanguageChange(language: "en" | "az") {
    const currentLang = activeLanguage;
    const newPathname = location.pathname.startsWith(`/${currentLang}`)
      ? `/${language}${location.pathname.slice(currentLang.length + 1)}`
      : `/${language}`;
    navigate(newPathname + location.search, { replace: true, state: location.state });
  }

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className="flex shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-1"
    >
      {languageOptions.map((option) => {
        const isActive = option.value === activeLanguage;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => handleLanguageChange(option.value)}
            className={[
              "rounded-lg px-2.5 py-1.5 text-sm font-medium transition",
              isActive
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
            ].join(" ")}
          >
            {option.value.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
