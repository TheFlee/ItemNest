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
    navigate(newPathname + location.search + location.hash, { replace: true, state: location.state });
  }

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className="flex shrink-0"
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
              "rounded-lg px-2 py-2 text-sm font-medium",
              isActive
                ? "text-[var(--text-primary)] underline decoration-2 underline-offset-8 decoration-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            ].join(" ")}
          >
            {option.value.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
