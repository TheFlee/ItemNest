import { LLink } from "../../components/common/LLink";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getAdminDashboard } from "../../api/dashboardApi";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import type { AdminDashboard } from "../../types/dashboard";
import { getApiErrorMessage } from "../../utils/error";

function getPercentage(value: number, total: number) {
  if (total <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((value / total) * 100));
}

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await getAdminDashboard();
        setDashboard(data);
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  if (isLoading || errorMessage || !dashboard) {
    return (
      <PageState
        isLoading={isLoading}
        errorMessage={errorMessage}
        isEmpty={!isLoading && !errorMessage && !dashboard}
        emptyMessage={t("adminPages.dashboard.emptyMessage")}
      />
    );
  }

  const cards = [
    {
      title: t("adminPages.dashboard.cards.totalUsers"),
      value: dashboard.totalUsersCount,
      description: t("adminPages.dashboard.cards.totalUsersDescription"),
      to: "/admin/users",
    },
    {
      title: t("adminPages.dashboard.cards.totalPosts"),
      value: dashboard.totalPostsCount,
      description: t("adminPages.dashboard.cards.totalPostsDescription"),
      to: "/admin/posts",
    },
    {
      title: t("adminPages.dashboard.cards.categories"),
      value: dashboard.totalCategoriesCount,
      description: t("adminPages.dashboard.cards.categoriesDescription"),
      to: "/admin/categories",
    },
    {
      title: t("adminPages.dashboard.cards.pendingReports"),
      value: dashboard.pendingReportsCount,
      description: t("adminPages.dashboard.cards.pendingReportsDescription"),
      to: "/admin/reports",
    },
  ];

  const moderationRows = [
    {
      label: t("adminPages.dashboard.moderationRows.openPosts"),
      value: dashboard.openPostsCount,
      percentage: getPercentage(dashboard.openPostsCount, dashboard.totalPostsCount),
    },
    {
      label: t("adminPages.dashboard.moderationRows.returnedPosts"),
      value: dashboard.returnedPostsCount,
      percentage: getPercentage(dashboard.returnedPostsCount, dashboard.totalPostsCount),
    },
    {
      label: t("adminPages.dashboard.moderationRows.closedPosts"),
      value: dashboard.closedPostsCount,
      percentage: getPercentage(dashboard.closedPostsCount, dashboard.totalPostsCount),
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={t("adminPages.dashboard.title")} />

      <section>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <LLink
              key={card.title}
              to={card.to}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)]"
            >
              <p className="text-sm font-medium text-[var(--text-secondary)]">{card.title}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                {card.value}
              </p>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{card.description}</p>
            </LLink>
          ))}
        </div>
      </section>

      <section>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm">
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {t("adminPages.dashboard.moderationSummary")}
          </h2>

          <div className="mt-6 space-y-5">
            {moderationRows.map((row) => (
              <div key={row.label}>
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{row.label}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t("adminPages.dashboard.moderationRows.ofPostVolume", {
                        percentage: row.percentage,
                      })}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{row.value}</p>
                </div>

                <div className="h-2.5 rounded-full bg-[var(--bg-surface)]">
                  <div
                    className="h-2.5 rounded-full bg-[var(--accent)]"
                    style={{ width: `${row.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </section>
    </div>
  );
}
