import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "../components/common/Logo";
import PhotoCredit from "../components/common/PhotoCredit";
import LanguageSwitcher from "../components/layout/LanguageSwitcher";
import { useLangPath } from "../hooks/useLangPath";

export default function AuthLayout() {
  const { t } = useTranslation();
  const home = useLangPath()("/");

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left panel, large screens only */}
      <div className="relative hidden lg:block">
        <img src="/sahil-metro.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(28,26,23,0.8),rgba(28,26,23,0.15))]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link to={home} className="self-start rounded-lg"><Logo /></Link>
          <div className="space-y-10">
          <p
            className="whitespace-pre-line text-5xl font-bold leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t("authLayout.headline")}
          </p>
            <PhotoCredit
              place={t("authLayout.place")}
              author="لاله171"
              page="https://commons.wikimedia.org/wiki/File:Sahil_metro_station_1.jpg"
            />
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-col bg-[var(--bg)] px-4 py-8 sm:px-8">
        <div className="flex items-center justify-between">
          <Link to={home} className="rounded-lg text-[var(--text-primary)] lg:hidden"><Logo /></Link>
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
