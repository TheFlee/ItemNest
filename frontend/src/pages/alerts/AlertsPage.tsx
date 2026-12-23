import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getAlerts, markAlertsRead } from "../../api/alertApi";
import ActionLink from "../../components/common/ActionLink";
import { LLink } from "../../components/common/LLink";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import type { MatchAlert } from "../../types/alert";
import { buildFileUrl } from "../../utils/api";
import { getApiErrorMessage } from "../../utils/error";
import { formatRelativeTime } from "../../utils/format";
import { getPostTypeColor, getPostTypeLabel } from "../../utils/post";

export default function AlertsPage() {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState<MatchAlert[] | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    getAlerts()
      .then((loaded) => {
        // What was new stays marked as new until the page is opened again.
        setAlerts(loaded);
        if (loaded.some((alert) => !alert.isRead)) markAlertsRead().catch(() => {});
      })
      .catch((error) => setErrorMessage(getApiErrorMessage(error)));
  }, []);

  if (errorMessage) return <PageState errorMessage={errorMessage} />;
  if (!alerts) return <PageState isLoading />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("alertsPage.title")} />

      {alerts.length === 0 ? (
        <PageState
          isEmpty
          emptyMessage={t("alertsPage.empty")}
          action={<ActionLink to="/create-post">{t("nav.createPost")}</ActionLink>}
        />
      ) : (
        <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <LLink
                to={`/posts/${alert.matchSlug}`}
                className="flex items-start gap-4 px-4 py-4 hover:bg-[var(--bg-surface)] focus-visible:shadow-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-5"
              >
                {alert.matchImageUrl ? (
                  <img
                    src={buildFileUrl(alert.matchImageUrl)}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                    <ion-icon name="image-outline" style={{ fontSize: "24px" }} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-[var(--text-secondary)]">
                      {t("alertsPage.mayMatch", { title: alert.postTitle })}
                    </span>
                    <span className="shrink-0 text-[var(--text-secondary)]">{formatRelativeTime(alert.createdAt)}</span>
                  </span>
                  <span className="mt-0.5 block font-semibold text-[var(--text-primary)]">{alert.matchTitle}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-sm text-[var(--text-secondary)]">
                    <span className="font-semibold" style={{ color: getPostTypeColor(alert.matchType) }}>
                      {getPostTypeLabel(alert.matchType)}
                    </span>
                    <span>{alert.matchLocation}</span>
                    {!alert.isRead && <span className="font-semibold text-[var(--accent)]">{t("alertsPage.new")}</span>}
                  </span>
                </span>
              </LLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
