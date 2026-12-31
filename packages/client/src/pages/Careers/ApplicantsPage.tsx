import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getApplicants,
  setApplicationStatus,
  type Applicant,
} from "../../api/careers.api";
import {
  cardClass,
  formatDate,
  secondaryButton,
  StatusBadge,
  useTr,
} from "../../components/careers/ui";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { getAvatarImageSrc, getCardImageSources } from "../../utils/cardImage";
import { formatCount } from "../../utils/formatCount";

function ApplicantsPage() {
  const { id = "" } = useParams();
  const { tr, isArabic } = useTr();
  useDocumentTitle(tr("Applicants | KinFeast", "المتقدمين | KinFeast"));
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    const res = await getApplicants(id);
    setTitle(res.job.title);
    setItems(res.applications);
  }

  useEffect(() => {
    load()
      .catch(() => setError(tr("Could not load applicants.", "تعذّر تحميل المتقدمين.")))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function mark(
    appId: string,
    status: "viewed" | "shortlisted" | "rejected" | "hired",
  ) {
    await setApplicationStatus(appId, status);
    await load();
  }

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 px-4 py-10 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          to="/hiring"
          className="text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
        >
          {tr("← Hiring", "← التوظيف")}
        </Link>
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-white">
          {tr("Applicants", "المتقدمين")}
          {title ? `: ${title}` : ""}
        </h1>
        {loading && <p className="text-stone-600 dark:text-stone-300">...</p>}
        {error && <p role="alert" className="text-rose-700 dark:text-rose-300">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <div className={cardClass}>
            <p className="text-stone-600 dark:text-stone-300">
              {tr("No applications yet.", "لا توجد طلبات تقديم بعد.")}
            </p>
          </div>
        )}
        {items.map((a) => (
          <article key={a.id} className={`${cardClass} space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {a.profile_image ? (
                  <img
                    src={getAvatarImageSrc(a.profile_image, 96)}
                    alt=""
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-xl font-bold text-orange-900">
                    {a.name.charAt(0)}
                  </div>
                )}
                <div>
                  <Link
                    to={`/chefs/${a.username}`}
                    className="text-lg font-bold text-stone-900 hover:text-orange-700 dark:text-white"
                  >
                    {a.name}
                  </Link>
                  <p className="text-sm text-stone-600 dark:text-stone-300">
                    {[a.title, a.location].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <div className="text-end">
                <StatusBadge status={a.status} />
                <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
                  {formatDate(a.created_at, isArabic)}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
              {[
                [tr("Recipes", "وصفات"), formatCount(a.published_count)],
                [tr("Likes", "لايكات"), a.total_likes],
                [tr("Reviews", "تقييمات"), formatCount(a.review_count)],
                [tr("Followers", "متابعين"), formatCount(a.follower_count)],
              ].map(([k, v]) => (
                <div
                  key={String(k)}
                  className="rounded-2xl bg-stone-100 p-3 dark:bg-stone-800"
                >
                  <dd className="text-xl font-bold text-stone-900 dark:text-white">{v}</dd>
                  <dt className="text-xs text-stone-600 dark:text-stone-300">{k}</dt>
                </div>
              ))}
            </dl>

            {a.bio && (
              <p className="text-sm text-stone-700 dark:text-stone-300">{a.bio}</p>
            )}
            {a.latest_recipes?.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                  {tr("Latest recipes", "آخر الوصفات")}
                </h3>
                <ul className="mt-2 grid gap-3 sm:grid-cols-3">
                  {a.latest_recipes.map((r) => (
                    <li key={r.slug}>
                      <Link to={`/recipes/${r.slug}`} className="block">
                        {r.recipe_image && (
                          <img
                            src={getCardImageSources(r.recipe_image).src}
                            alt=""
                            loading="lazy"
                            className="h-24 w-full rounded-xl object-cover"
                          />
                        )}
                        <span className="mt-1 block text-sm font-semibold text-stone-800 hover:text-orange-700 dark:text-stone-200">
                          {r.title}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded-2xl border border-stone-200 p-4 dark:border-stone-700">
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                {tr("Cover message", "رسالة التقديم")}
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm text-stone-700 dark:text-stone-300">
                {a.cover_message}
              </p>
              {a.contact_email && (
                <a
                  href={`mailto:${a.contact_email}`}
                  className="mt-2 inline-block text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
                >
                  {a.contact_email}
                </a>
              )}
            </div>
            {a.status !== "withdrawn" && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondaryButton} onClick={() => mark(a.id, "shortlisted")}>
                  {tr("Shortlist", "قائمة مختصرة")}
                </button>
                <button type="button" className={secondaryButton} onClick={() => mark(a.id, "hired")}>
                  {tr("Hire", "تعيين")}
                </button>
                <button type="button" className={secondaryButton} onClick={() => mark(a.id, "rejected")}>
                  {tr("Reject", "رفض")}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}

export default ApplicantsPage;
