import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import {
  applyToJob,
  getApiErrorMessage,
  getJob,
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
import { useMetaDescription } from "../../hooks/useMetaDescription";

function CareerDetailPage() {
  const { slug = "" } = useParams();
  const { tr, isArabic } = useTr();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [job, setJob] = useState<PublicJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useDocumentTitle(
    job ? `${job.title} | ${job.org_name} | KinFeast` : "Careers | KinFeast",
  );

  useMetaDescription(
    job
      ? `${job.title} at ${job.org_name}${
          job.location ? ` in ${job.location}` : ""
        } - a food job posted on KinFeast. Chefs apply with their KinFeast profile.`
      : null,
  );

  useEffect(() => {
    let active = true;
    getJob(slug)
      .then((j) => active && setJob(j))
      .catch(() => active && setMissing(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await applyToJob(slug, message.trim());
      setDone(true);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          tr("Could not send your application.", "تعذّر إرسال طلبك."),
        ),
      );
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-stone-600 dark:text-stone-300">
        {tr("Loading...", "جاري التحميل...")}
      </div>
    );
  }

  if (missing || !job) {
    return (
      <div
        dir={isArabic ? "rtl" : "ltr"}
        className="mx-auto max-w-xl px-4 py-24 text-center"
      >
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          {tr("This job is not available", "هذه الوظيفة غير متاحة")}
        </h1>
        <p className="mt-2 text-stone-600 dark:text-stone-300">
          {tr(
            "It may have been closed or removed.",
            "قد تكون أُغلقت أو أُزيلت.",
          )}
        </p>
        <Link to="/careers" className={`${primaryButton} mt-6`}>
          {tr("Back to careers", "العودة إلى الوظائف")}
        </Link>
      </div>
    );
  }

  const salary = formatSalary(job);

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 px-4 py-10 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/careers"
          className="text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
        >
          {tr("← All jobs", "← كل الوظائف")}
        </Link>

        <article className={cardClass}>
          <h1 className="text-3xl font-extrabold text-stone-900 dark:text-white">
            {job.title}
          </h1>
          <p className="mt-2 font-semibold text-orange-700 dark:text-orange-400">
            {job.org_name} · {orgLabel(job.org_type, isArabic)}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-stone-600 dark:text-stone-300">
            <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-900 dark:bg-orange-950 dark:text-orange-200">
              {typeLabel(job.employment_type, isArabic)}
            </span>
            {jobPlace(job, isArabic) && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {jobPlace(job, isArabic)}
              </span>
            )}
            {salary && <span>{salary}</span>}
            <span>{formatDate(job.created_at, isArabic)}</span>
          </div>

          <h2 className="mt-8 text-lg font-bold text-stone-900 dark:text-white">
            {tr("About the role", "عن الوظيفة")}
          </h2>
          <p className="mt-2 whitespace-pre-line text-stone-700 dark:text-stone-300">
            {job.description}
          </p>
          {job.requirements && (
            <>
              <h2 className="mt-6 text-lg font-bold text-stone-900 dark:text-white">
                {tr("Requirements", "المطلوب")}
              </h2>
              <p className="mt-2 whitespace-pre-line text-stone-700 dark:text-stone-300">
                {job.requirements}
              </p>
            </>
          )}
          {job.org_description && (
            <>
              <h2 className="mt-6 text-lg font-bold text-stone-900 dark:text-white">
                {tr("About", "عن")} {job.org_name}
              </h2>
              <p className="mt-2 whitespace-pre-line text-stone-700 dark:text-stone-300">
                {job.org_description}
              </p>
            </>
          )}
          {job.org_website && (
            <a
              href={job.org_website}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
            >
              {job.org_website}
            </a>
          )}
        </article>

        <section className={cardClass}>
          <h2 className="text-xl font-bold text-stone-900 dark:text-white">
            {tr("Apply", "التقدّم للوظيفة")}
          </h2>
          {!isAuthenticated && (
            <>
              <p className="mt-2 text-stone-600 dark:text-stone-300">
                {tr(
                  "Sign in with your chef account to apply. Your profile and recipes are sent with your application.",
                  "سجّل الدخول بحساب الشيف للتقديم. يُرسَل ملفك ووصفاتك مع الطلب.",
                )}
              </p>
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className={`${primaryButton} mt-4`}
              >
                {tr("Sign in to apply", "سجّل الدخول للتقديم")}
              </Link>
            </>
          )}
          {isAuthenticated && user?.role !== "chef" && (
            <p className="mt-2 text-stone-600 dark:text-stone-300">
              {tr(
                "Only chef accounts can apply. Chefs apply with their KinFeast profile.",
                "التقديم للشيفات فقط. يتقدّم الشيف بملفه الشخصي على KinFeast.",
              )}
            </p>
          )}
          {isAuthenticated && user?.role === "chef" && !done && (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <p className="text-sm text-stone-600 dark:text-stone-300">
                {tr(
                  "No CV needed. The employer sees your profile, your latest recipes, and this message.",
                  "لا حاجة إلى CV. سيرى صاحب العمل ملفك وأحدث وصفاتك وهذه الرسالة.",
                )}
              </p>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                minLength={20}
                maxLength={3000}
                rows={6}
                aria-label={tr("Cover message", "رسالة التقديم")}
                placeholder={tr(
                  "Why are you a good fit? (at least 20 characters)",
                  "لماذا أنت مناسب لهذه الوظيفة؟ (٢٠ حرفاً على الأقل)",
                )}
                className={inputClass}
              />
              {error && (
                <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              )}
              <button type="submit" disabled={sending} className={primaryButton}>
                {sending
                  ? tr("Sending...", "جاري الإرسال...")
                  : tr("Send application", "أرسل الطلب")}
              </button>
            </form>
          )}
          {done && (
            <div className="mt-3">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                {tr("Application sent.", "تم إرسال الطلب.")}
              </p>
              <Link to="/my-applications" className={`${secondaryButton} mt-3`}>
                {tr("View my applications", "عرض طلباتي")}
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default CareerDetailPage;
