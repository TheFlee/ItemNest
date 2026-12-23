import { useEffect, useState } from "react";
import { LLink } from "../../components/common/LLink";
import { useTranslation } from "react-i18next";
import { getMyReports } from "../../api/reportApi";
import ActionLink from "../../components/common/ActionLink";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import type { ReportItem } from "../../types/report";
import { getApiErrorMessage } from "../../utils/error";
import { formatDate } from "../../utils/format";
import {
  getReportReasonLabel,
  getReportStatusClassName,
  getReportStatusLabel,
} from "../../utils/report";

export default function MyReportsPage() {
  const { t } = useTranslation();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadReports() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await getMyReports();
        setReports(data);
      } catch (error: any) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadReports();
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
      </div>
    );
  }

  if (errorMessage || reports.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("myReportsPage.title")} />
        <PageState
          isLoading={false}
          errorMessage={errorMessage}
          isEmpty={!errorMessage && reports.length === 0}
          emptyMessage={t("myReportsPage.empty")}
          action={<ActionLink to="/">{t("myReportsPage.actions.browsePosts")}</ActionLink>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("myReportsPage.title")} description={t("myReportsPage.description")} />

      <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
        {reports.map((report) => (
          <li key={report.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:p-6">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold leading-snug text-[var(--text-primary)]">
                <LLink to={`/posts/${report.itemPostSlug}`} className="hover:underline">
                  {report.itemPostTitle}
                </LLink>
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {getReportReasonLabel(report.reason)}, {formatDate(report.createdAt)}
              </p>
              {report.description && (
                <p className="mt-3 max-w-[65ch] whitespace-pre-wrap text-[0.9375rem] leading-6 text-[var(--text-primary)]">
                  {report.description}
                </p>
              )}
            </div>
            <div className="shrink-0 sm:text-right">
              <span className={`inline-flex rounded-lg px-2.5 py-1 text-sm font-medium ${getReportStatusClassName(report.status)}`}>
                {getReportStatusLabel(report.status)}
              </span>
              {report.reviewedAt && (
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{formatDate(report.reviewedAt)}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
