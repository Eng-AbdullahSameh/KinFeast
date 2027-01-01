import { Briefcase, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  EMPLOYMENT_TYPES,
  getJobs,
  type JobPagination,
  type PublicJob,
} from "../../api/careers.api";
import {
  cardClass,
  formatDate,
  formatSalary,
  inputClass,
  jobPlace,
  orgLabel,
  primaryButton,
  secondaryButton,
  typeLabel,
  useTr,
} from "../../components/careers/ui";
import { useAuth } from "../../hooks/useAuth";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

function CareersPage() {
  const { tr, isArabic } = useTr();
  const { user } = useAuth();
  useDocumentTitle(tr("Careers | KinFeast", "الوظائف | KinFeast"));

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [remote, setRemote] = useState(false);
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [pagination, setPagination] = useState<JobPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    getJobs({ search: query, type, remote, page })
      .then((res) => {
        if (!active) return;
        setJobs(res.jobs);
        setPagination(res.pagination);
      })
      .catch(() => active && setFailed(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [query, type, remote, page]);

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 dark:bg-stone-950"
    >
      <section className="border-b border-stone-200 bg-white px-4 py-14 dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-700 dark:text-orange-400">
            {tr("Careers", "الوظائف")}
          </p>
          <h1 className="mt-3 text-4xl font-extrabold text-stone-900 dark:text-white sm:text-5xl">
            {tr(
              "Food jobs, hosted by the chefs who cook them",
              "وظائف الطعام من الشيفات الذين يعدّونها",
            )}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-stone-600 dark:text-stone-300">
            {tr(
              "Restaurants, cooking channels and brands post roles here. Chefs apply with their KinFeast profile: your recipes, likes and reviews are your CV.",
              "تنشر المطاعم وقنوات الطبخ والعلامات التجارية الوظائف هنا. يتقدّم الشيف بملفه الشخصي على KinFeast: وصفاتك وإعجاباتك وتقييماتك هي سيرتك الذاتية.",
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {user?.role === "chef" && (
              <Link to="/my-applications" className={secondaryButton}>
                {tr("My applications", "طلباتي")}
              </Link>
            )}
            <Link to="/hiring" className={primaryButton}>
              {tr("Post a job", "انشر وظيفة")}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(search.trim());
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-3 start-3 h-5 w-5 text-stone-500"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("Search jobs", "ابحث عن وظيفة")}
              aria-label={tr("Search jobs", "ابحث عن وظيفة")}
              className={`${inputClass} ps-11`}
            />
          </div>
          <select
            value={type}
            onChange={(e) => {
              setPage(1);
              setType(e.target.value);
            }}
            aria-label={tr("Job type", "نوع الوظيفة")}
            className={`${inputClass} sm:w-48`}
          >
            <option value="">{tr("All types", "كل الأنواع")}</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {typeLabel(t, isArabic)}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold text-stone-700 dark:text-stone-200">
            <input
              type="checkbox"
              checked={remote}
              onChange={(e) => {
                setPage(1);
                setRemote(e.target.checked);
              }}
              className="h-4 w-4 accent-orange-700"
            />
            {tr("Remote", "عن بُعد")}
          </label>
          <button type="submit" className={primaryButton}>
            {tr("Search", "بحث")}
          </button>
        </form>

        <div className="mt-8 space-y-4" aria-live="polite">
          {loading && (
            <p className="py-10 text-center text-stone-600 dark:text-stone-300">
              {tr("Loading jobs...", "جاري تحميل الوظائف...")}
            </p>
          )}
          {failed && !loading && (
            <p className="py-10 text-center text-rose-700 dark:text-rose-300">
              {tr(
                "Could not load jobs. Try again in a moment.",
                "تعذّر تحميل الوظائف. حاول مرة أخرى بعد قليل.",
              )}
            </p>
          )}
          {!loading && !failed && jobs.length === 0 && (
            <div className={`${cardClass} text-center`}>
              <Briefcase
                className="mx-auto h-10 w-10 text-orange-700 dark:text-orange-400"
                aria-hidden="true"
              />
              <h2 className="mt-4 text-xl font-bold text-stone-900 dark:text-white">
                {tr("No open jobs right now", "لا توجد وظائف مفتوحة حالياً")}
              </h2>
              <p className="mt-2 text-stone-600 dark:text-stone-300">
                {tr(
                  "New roles appear here as soon as an approved employer posts them. Hiring? Post the first one.",
                  "تظهر الوظائف الجديدة هنا بمجرد أن تنشرها جهة معتمدة. هل توظّف؟ انشر أول وظيفة.",
                )}
              </p>
              <Link to="/hiring" className={`${primaryButton} mt-5`}>
                {tr("Post a job", "انشر وظيفة")}
              </Link>
            </div>
          )}
          {!loading &&
            jobs.map((job) => {
              const salary = formatSalary(job);
              return (
                <Link
                  key={job.id}
                  to={`/careers/${job.slug}`}
                  className={`${cardClass} block transition hover:border-orange-400`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-stone-900 dark:text-white">
                        {job.title}
                      </h2>
                      <p className="mt-1 text-sm font-semibold text-orange-700 dark:text-orange-400">
                        {job.org_name} · {orgLabel(job.org_type, isArabic)}
                      </p>
                    </div>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-900 dark:bg-orange-950 dark:text-orange-200">
                      {typeLabel(job.employment_type, isArabic)}
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-stone-600 dark:text-stone-300">
                    {job.description}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-stone-600 dark:text-stone-300">
                    {jobPlace(job, isArabic) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        {jobPlace(job, isArabic)}
                      </span>
                    )}
                    {salary && <span>{salary}</span>}
                    <span>{formatDate(job.created_at, isArabic)}</span>
                  </div>
                </Link>
              );
            })}
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className={secondaryButton}
            >
              {tr("Previous", "السابق")}
            </button>
            <span className="text-sm text-stone-600 dark:text-stone-300">
              {page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className={secondaryButton}
            >
              {tr("Next", "التالي")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default CareersPage;
