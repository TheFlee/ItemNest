import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LLink } from "../../components/common/LLink";
import { getAllReports, reviewReport } from "../../api/reportApi";
import Stats from "../../components/admin/Stats";
import { LIST, ROW_BUTTON, ROW_BUTTON_DANGER } from "../../components/admin/rowStyles";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import FormSelect from "../../components/forms/FormSelect";
import type { ReportItem } from "../../types/report";
import { getApiErrorMessage } from "../../utils/error";
import { formatDate } from "../../utils/format";
import {
  getReportReasonLabel,
  getReportStatusLabel,
} from "../../utils/report";
import { useToast } from "../../context/ToastContext";

export default function AdminReportsPage() {
  const { t } = useTranslation();
  const { show } = useToast();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const reportStatusFilterOptions = useMemo(
    () => [
      { label: t("adminPages.reports.pending"), value: 1 },
      { label: t("adminPages.reports.reviewed"), value: 2 },
      { label: t("adminPages.reports.rejected"), value: 3 },
    ],
    [t]
  );

  useEffect(() => {
    async function loadReports() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await getAllReports();
        setReports(data);
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadReports();
  }, []);

  async function handleReview(id: string, status: number) {
    setErrorMessage("");
    setProcessingId(id);

    try {
      const updated = await reviewReport(id, { status });

      setReports((prev) =>
        prev.map((report) => (report.id === id ? updated : report))
      );

      show(
        status === 2
          ? t("adminPages.reports.successReviewed")
          : t("adminPages.reports.successRejected"),
        "success"
      );
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  const metrics = useMemo(() => {
    return {
      total: reports.length,
      pending: reports.filter((report) => report.status === 1).length,
      reviewed: reports.filter((report) => report.status === 2).length,
      rejected: reports.filter((report) => report.status === 3).length,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (statusFilter === "") {
      return reports;
    }

    return reports.filter((report) => report.status === Number(statusFilter));
  }, [reports, statusFilter]);

  if (isLoading || errorMessage || reports.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("adminPages.reports.title")} />
        <PageState
          isLoading={isLoading}
          errorMessage={errorMessage}
          isEmpty={!isLoading && !errorMessage && reports.length === 0}
          emptyMessage={t("adminPages.reports.emptyMessage")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t("adminPages.reports.title")} />

      <section>
        <Stats
          items={[
            { label: t("adminPages.reports.totalReports"), value: metrics.total },
            { label: t("adminPages.reports.pending"), value: metrics.pending },
            { label: t("adminPages.reports.reviewed"), value: metrics.reviewed },
            { label: t("adminPages.reports.rejected"), value: metrics.rejected },
          ]}
        />

        <div className="mt-6 flex flex-wrap items-end gap-4">
          <div className="w-full max-w-xs">
            <FormSelect
              label={t("adminPages.reports.statusLabel")}
              value={statusFilter}
              onChange={setStatusFilter}
              options={reportStatusFilterOptions}
              placeholder={t("adminPages.reports.allReports")}
            />
          </div>
          <p className="pb-2.5 text-sm text-[var(--text-secondary)]">
            {t("adminPages.reports.showing", { filtered: filteredReports.length, total: reports.length })}
          </p>
        </div>
      </section>

      {filteredReports.length === 0 ? (
        <PageState isEmpty emptyMessage={t("adminPages.reports.noMatch")} />
      ) : (
        <ul className={LIST}>
          {filteredReports.map((report) => {
            const isProcessing = processingId === report.id;

            return (
              <li key={report.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:justify-between sm:gap-8 sm:p-5">
                <div className="min-w-0">
                  <h2 className="font-semibold leading-snug text-[var(--text-primary)]">
                    <LLink to={`/posts/${report.itemPostSlug}`} className="hover:underline">
                      {report.itemPostTitle}
                    </LLink>
                  </h2>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">{getReportReasonLabel(report.reason)}</span>
                    <span>{report.reporterFullName}</span>
                    <span>{formatDate(report.createdAt)}</span>
                  </p>
                  {report.description && (
                    <p className="mt-2 max-w-[75ch] whitespace-pre-wrap text-sm leading-6 text-[var(--text-primary)]">
                      {report.description}
                    </p>
                  )}
                </div>

                {report.status === 1 ? (
                  <div className="flex shrink-0 flex-wrap items-start gap-2">
                    <button
                      type="button"
                      onClick={() => void handleReview(report.id, 2)}
                      disabled={isProcessing}
                      className={ROW_BUTTON}
                    >
                      {t("adminPages.reports.markReviewed")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReview(report.id, 3)}
                      disabled={isProcessing}
                      className={ROW_BUTTON_DANGER}
                    >
                      {t("adminPages.reports.reject")}
                    </button>
                  </div>
                ) : (
                  <p className="shrink-0 text-sm text-[var(--text-secondary)] sm:text-right">
                    <span className="block font-medium text-[var(--text-primary)]">{getReportStatusLabel(report.status)}</span>
                    {report.reviewedAt && formatDate(report.reviewedAt)}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
