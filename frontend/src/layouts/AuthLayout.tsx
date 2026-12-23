import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/layout/LanguageSwitcher";
import { useLangPath } from "../hooks/useLangPath";

export default function AuthLayout() {
  const { t } = useTranslation();
  const home = useLangPath()("/");

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left panel, large screens only */}
      <div className="relative hidden lg:block">
        <img src="/auth.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#1c1a17]/55" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link to={home} className="flex items-center gap-3 self-start rounded-xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold">IN</span>
            <span className="text-lg font-semibold">{t("brand.name")}</span>
          </Link>
          <p
            className="whitespace-pre-line text-5xl font-bold leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t("authLayout.headline")}
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-col bg-[var(--bg)] px-4 py-8 sm:px-8">
        <div className="flex items-center justify-between">
          <Link to={home} className="flex items-center gap-2 rounded-lg lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-white">IN</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{t("brand.name")}</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitcher />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
