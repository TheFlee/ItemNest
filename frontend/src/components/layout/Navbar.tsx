import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { LLink, LNavLink } from "../common/LLink";
import Logo from "../common/Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import { getAlerts } from "../../api/alertApi";
import { getUserChats } from "../../api/chatApi";

interface NavItem {
  to: string;
  label: string;
  icon: string;
  badge?: number;
}

const primaryButton =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]";
const secondaryButton =
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface)]";
const menuItem =
  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition";

function mainLinkClass({ isActive }: { isActive: boolean }) {
  return [
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium",
    isActive ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
  ].join(" ");
}

function menuLinkClass({ isActive }: { isActive: boolean }) {
  return `${menuItem} ${
    isActive ? "bg-[var(--bg-surface)] text-[var(--accent)]" : "text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
  }`;
}

export default function Navbar() {
  const { t } = useTranslation();
  const { isAuthenticated, user, logout } = useAuth();
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);
  const [newAlerts, setNewAlerts] = useState(0);
  const { pathname } = useLocation();
  // Opening that page marks everything as read.
  const shownAlerts = pathname.endsWith("/alerts") ? 0 : newAlerts;
  const userMenuRef = useRef<HTMLDivElement>(null);
  const isAdmin = user?.roles.includes("Admin") ?? false;

  useEffect(() => {
    if (!user) return;

    const fetchUnread = async () => {
      try {
        const chats = await getUserChats();
        setTotalUnread(chats.reduce((sum, c) => sum + c.unreadCount, 0));
      } catch {
        // ignore polling errors
      }
    };
    const fetchAlerts = async () => {
      try {
        setNewAlerts((await getAlerts()).filter((alert) => !alert.isRead).length);
      } catch {
        // ignore polling errors
      }
    };

    const refresh = () => {
      void fetchUnread();
      void fetchAlerts();
    };

    refresh();
    const id = setInterval(refresh, 30_000);
    return () => clearInterval(id);
  }, [user, pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setUserMenuOpen(false);
    };
    const closeOutside = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) setUserMenuOpen(false);
    };

    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("mousedown", closeOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("mousedown", closeOutside);
    };
  }, [userMenuOpen]);

  const mainLinks: NavItem[] = [
    { to: "/", label: t("nav.browse"), icon: "search-outline" },
    ...(isAuthenticated
      ? [
          { to: "/my-posts", label: t("nav.myPosts"), icon: "document-text-outline" },
          { to: "/chats", label: t("nav.messages"), icon: "chatbubbles-outline", badge: totalUnread },
        ]
      : []),
  ];

  const personalLinks: NavItem[] = [
    { to: "/favorites", label: t("nav.favorites"), icon: "heart-outline" },
    { to: "/my-reports", label: t("nav.myReports"), icon: "flag-outline" },
    { to: "/account", label: t("nav.account"), icon: "person-circle-outline" },
    ...(isAdmin ? [{ to: "/admin/dashboard", label: t("nav.admin"), icon: "shield-outline" }] : []),
  ];

  function closeMenus() {
    setPhoneMenuOpen(false);
    setUserMenuOpen(false);
  }

  function handleLogout() {
    closeMenus();
    logout();
  }

  function renderLink({ to, label, icon, badge }: NavItem, className: typeof mainLinkClass) {
    return (
      <LNavLink key={to} to={to} end={to === "/"} className={className} onClick={closeMenus}>
        {className === menuLinkClass && <ion-icon name={icon} style={{ fontSize: "16px" }} />}
        {label}
        {badge != null && badge > 0 && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </LNavLink>
    );
  }

  const logoutButton = (
    <button
      type="button"
      onClick={handleLogout}
      className={`${menuItem} text-[var(--text-primary)] hover:bg-[var(--bg-surface)]`}
    >
      <ion-icon name="log-out-outline" style={{ fontSize: "16px" }} />
      {t("nav.logout")}
    </button>
  );

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg-card)]">
      <div className="mx-auto w-full max-w-[88rem] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 py-3">
          <LLink to="/" onClick={closeMenus} className="shrink-0 rounded-lg text-[var(--text-primary)]">
            <Logo />
          </LLink>

          <nav aria-label={t("nav.mainMenu")} className="hidden flex-1 items-center gap-1 pl-4 lg:flex">
            {mainLinks.map((link) => renderLink(link, mainLinkClass))}
          </nav>

          <div className="flex items-center gap-2 lg:gap-3">
            <LanguageSwitcher />

            {isAuthenticated && (
              <LNavLink
                to="/alerts"
                onClick={closeMenus}
                aria-label={shownAlerts > 0 ? t("nav.alertsNew", { count: shownAlerts }) : t("alertsPage.title")}
                className={({ isActive }) =>
                  `relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-[var(--bg-surface)] ${
                    isActive ? "text-[var(--accent)]" : "text-[var(--text-primary)]"
                  }`
                }
              >
                <ion-icon name="notifications-outline" style={{ fontSize: "22px" }} />
                {shownAlerts > 0 && (
                  <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {shownAlerts}
                  </span>
                )}
              </LNavLink>
            )}

            <div className="hidden items-center gap-3 lg:flex">
              {isAuthenticated ? (
                <>
                  <LLink to="/create-post" onClick={closeMenus} className={primaryButton}>
                    <ion-icon name="add-circle-outline" style={{ fontSize: "16px" }} />
                    {t("nav.createPost")}
                  </LLink>

                  <div ref={userMenuRef} className="relative">
                    <button
                      type="button"
                      aria-expanded={userMenuOpen}
                      onClick={() => setUserMenuOpen((open) => !open)}
                      className={`${secondaryButton} max-w-48 gap-2`}
                    >
                      <span className="truncate">{user?.fullName}</span>
                      <ion-icon
                        name={userMenuOpen ? "chevron-up-outline" : "chevron-down-outline"}
                        style={{ fontSize: "14px", flexShrink: 0 }}
                      />
                    </button>

                    {userMenuOpen && (
                      <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-2 shadow-[0_12px_40px_rgba(28,26,23,0.14)]">
                        {personalLinks.map((link) => renderLink(link, menuLinkClass))}
                        <div className="mt-2 border-t border-[var(--border)] pt-2">{logoutButton}</div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <LLink to="/login" className={secondaryButton}>{t("nav.login")}</LLink>
                  <LLink to="/register" className={primaryButton}>{t("nav.register")}</LLink>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPhoneMenuOpen((open) => !open)}
              aria-expanded={phoneMenuOpen}
              aria-label={t(phoneMenuOpen ? "nav.closeMenu" : "nav.openMenu")}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] lg:hidden"
            >
              <ion-icon name={phoneMenuOpen ? "close-outline" : "menu-outline"} style={{ fontSize: "20px" }} />
              {totalUnread > 0 && !phoneMenuOpen && (
                <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[var(--bg-card)] bg-red-600" />
              )}
            </button>
          </div>
        </div>

        {phoneMenuOpen && (
          <nav aria-label={t("nav.mainMenu")} className="border-t border-[var(--border)] py-3 lg:hidden">
            {mainLinks.map((link) => renderLink(link, menuLinkClass))}

            {isAuthenticated ? (
              <>
                <LLink to="/create-post" onClick={closeMenus} className={`${primaryButton} my-3 w-full`}>
                  <ion-icon name="add-circle-outline" style={{ fontSize: "16px" }} />
                  {t("nav.createPost")}
                </LLink>
                <p className="truncate border-t border-[var(--border)] px-3 pb-1 pt-4 text-sm text-[var(--text-secondary)]">
                  {user?.fullName}
                </p>
                {personalLinks.map((link) => renderLink(link, menuLinkClass))}
                {logoutButton}
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <LLink to="/login" onClick={closeMenus} className={secondaryButton}>{t("nav.login")}</LLink>
                <LLink to="/register" onClick={closeMenus} className={primaryButton}>{t("nav.register")}</LLink>
              </div>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
