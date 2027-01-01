import { Flag, LoaderCircle, Star } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getAdminReviewReports,
  updateAdminReviewReport,
  type AdminReviewReport,
  type ReviewReportStatus,
} from "../../api/admin.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useAdminText } from "../../i18n/admin";

const FILTERS: { id: ReviewReportStatus | ""; label: string }[] = [
  { id: "", label: "All" },
  { id: "open", label: "Open" },
  { id: "reviewed", label: "Reviewed" },
  { id: "dismissed", label: "Dismissed" },
];

const REASON_LABELS: Record<AdminReviewReport["reason"], string> = {
  spam: "Spam",
  abuse: "Abusive",
  "off-topic": "Off topic",
  other: "Something else",
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

function AdminReportsPage() {
  const t = useAdminText();
  useDocumentTitle(t("Review reports"));

  const [filter, setFilter] = useState<ReviewReportStatus | "">("open");
  const [reports, setReports] = useState<AdminReviewReport[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (status: ReviewReportStatus | "") => {
    setIsLoading(true);
    setError("");

    try {
      const result = await getAdminReviewReports(status);

      setReports(result.reports);

      const nextCounts: Record<string, number> = {};

      for (const row of result.counts) {
        nextCounts[row.status] = row.count;
      }

      setCounts(nextCounts);
    } catch {
      setError("We couldn't load the review reports.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const setStatus = async (id: string, status: ReviewReportStatus) => {
    setBusyId(id);

    try {
      await updateAdminReviewReport(id, status);
      await load(filter);
    } catch {
      setError("We couldn't update that report.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="min-h-[calc(100vh-72px)] bg-stone-100 dark:bg-stone-950">
      <div className="mx-auto max-w-[1600px] p-5 sm:p-7 lg:p-8">
      <div className="space-y-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300">
            <Flag size={14} />
            {t("Moderation")}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-3xl">
            {t("Review reports")}
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
            {t("Reviews people flagged, with the review itself so you can judge it.")}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
          <Flag size={16} />
          {counts.open ?? 0} open
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id || "all"}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              filter === item.id
                ? "border-orange-600 bg-orange-700 text-white"
                : "border-stone-200 bg-white text-stone-600 hover:border-orange-300 hover:text-orange-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"
            }`}
          >
            {t(item.label)}
            {item.id ? (
              <span className="ml-2 text-xs opacity-70">{counts[item.id] ?? 0}</span>
            ) : null}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {isLoading ? (
        <div className="flex items-center gap-3 rounded-3xl border border-stone-200 bg-white p-8 text-sm text-stone-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
          <LoaderCircle size={18} className="animate-spin" />
          {t("Loading reports...")}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-700 dark:bg-stone-900">
          <Flag size={26} className="mx-auto text-stone-400" />

          <p className="mt-3 font-semibold text-stone-900 dark:text-white">
            {t("Nothing reported")}
          </p>

          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("Reports from recipe pages land here.")}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li
              key={report.id}
              className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-orange-500/10 px-2.5 py-0.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
                    {REASON_LABELS[report.reason]}
                  </span>

                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    reported by {report.reporter_name} ({report.reporter_email})
                  </span>
                </div>

                <span className="text-xs text-stone-400 dark:text-stone-500">
                  {formatDate(report.created_at)}
                </span>
              </div>

              <div className="mt-4 rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1 font-semibold text-stone-900 dark:text-white">
                    <Star size={14} className="text-orange-500" />
                    {report.rating}/5
                  </span>

                  <span className="text-stone-500 dark:text-stone-400">
                    by {report.review_author_name} on{" "}
                    <Link
                      to={`/recipes/${report.recipe_slug}`}
                      className="font-semibold text-orange-700 hover:text-orange-800 dark:text-orange-400"
                    >
                      {report.recipe_title}
                    </Link>
                  </span>
                </div>

                {report.comment && (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700 dark:text-stone-300">
                    {report.comment}
                  </p>
                )}

                {report.note && (
                  <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                    Reporter's note: {report.note}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === report.id}
                  onClick={() => void setStatus(report.id, "reviewed")}
                  className="rounded-xl bg-orange-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-800 disabled:opacity-60"
                >
                  {t("Mark reviewed")}
                </button>

                <button
                  type="button"
                  disabled={busyId === report.id}
                  onClick={() => void setStatus(report.id, "dismissed")}
                  className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:text-stone-200"
                >
                  {t("Dismiss")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
      </div>
    </main>
  );
}

export default AdminReportsPage;
