import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { LLink } from "../common/LLink";

export default function Footer() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();

  const links = [
    { to: "/", label: t("nav.browse") },
    ...(isAuthenticated
      ? [
          { to: "/my-posts", label: t("nav.myPosts") },
          { to: "/chats", label: t("nav.messages") },
          { to: "/create-post", label: t("nav.createPost") },
        ]
      : [
          { to: "/login", label: t("nav.login") },
          { to: "/register", label: t("nav.register") },
        ]),
    { to: "/privacy", label: t("privacyPage.title") },
  ];

  return (
    <footer className="mt-10 border-t border-[var(--border)]">
      <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-4 px-4 py-8 text-sm text-[var(--text-secondary)] sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <p>
          © {new Date().getFullYear()} {t("brand.name")}. {t("footer.rights")}
        </p>
        <nav aria-label={t("footer.navigation")}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.to}>
                <LLink to={link.to} className="hover:text-[var(--text-primary)] hover:underline">
                  {link.label}
                </LLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
