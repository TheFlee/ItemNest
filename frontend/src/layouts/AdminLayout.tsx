import { useTranslation } from "react-i18next";
import { Outlet } from "react-router-dom";
import { LNavLink } from "../components/common/LLink";

export default function AdminLayout() {
  const { t } = useTranslation();

  const links = [
    { to: "/admin/dashboard", label: t("nav.adminDashboard"), icon: "speedometer-outline" },
    { to: "/admin/posts", label: t("nav.adminPosts"), icon: "layers-outline" },
    { to: "/admin/reports", label: t("nav.adminReports"), icon: "flag-outline" },
    { to: "/admin/users", label: t("nav.adminUsers"), icon: "people-outline" },
    { to: "/admin/categories", label: t("nav.adminCategories"), icon: "pricetag-outline" },
  ];

  return (
    <div className="space-y-6">
      <nav
        aria-label={t("nav.admin")}
        className="flex gap-1 overflow-x-auto border-b border-[var(--border)]"
      >
        {links.map((link) => (
          <LNavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              [
                "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-medium transition",
                isActive
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              ].join(" ")
            }
          >
            <ion-icon name={link.icon} style={{ fontSize: "16px" }} />
            {link.label}
          </LNavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
