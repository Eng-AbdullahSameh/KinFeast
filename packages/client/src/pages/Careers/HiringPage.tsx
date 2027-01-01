import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getApiErrorMessage,
  getEmployerProfile,
  getMyJobs,
  ORG_TYPES,
  saveEmployerProfile,
  updateJob,
  type EmployerProfile,
  type MyJob,
  type OrgType,
} from "../../api/careers.api";
import {
  cardClass,
  inputClass,
  orgLabel,
  primaryButton,
  secondaryButton,
  typeLabel,
  useTr,
} from "../../components/careers/ui";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

function HiringPage() {
  const { tr, isArabic } = useTr();
  useDocumentTitle(tr("Hiring | KinFeast", "التوظيف | KinFeast"));

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<EmployerProfile | null>(null);
  const [jobs, setJobs] = useState<MyJob[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    orgName: "",
    orgType: "restaurant" as OrgType,
    city: "",
    country: "",
    website: "",
    description: "",
  });

  async function load() {
    const p = await getEmployerProfile();
    setProfile(p);
    if (p) {
      setForm({
        orgName: p.org_name,
        orgType: p.org_type,
        city: p.city ?? "",
        country: p.country ?? "",
        website: p.website ?? "",
        description: p.description ?? "",
      });
      setJobs(await getMyJobs());
    }
  }

  useEffect(() => {
    load()
      .catch(() => setError(tr("Could not load.", "تعذّر التحميل.")))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await saveEmployerProfile(form);
      await load();
      setEditing(false);
    } catch (err) {
      setError(getApiErrorMessage(err, tr("Could not save.", "تعذّر الحفظ.")));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(job: MyJob) {
    await updateJob(job.id, { status: job.status === "open" ? "closed" : "open" });
    setJobs(await getMyJobs());
  }

  const showForm = !profile || editing;

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 px-4 py-10 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="text-3xl font-extrabold text-stone-900 dark:text-white">
            {tr("Hiring", "التوظيف")}
          </h1>
          <p className="mt-2 text-stone-600 dark:text-stone-300">
            {tr(
              "Post jobs and review chefs who apply. These details show on your job posts only, never on your chef profile.",
              "انشر الوظائف وراجع الشيفات المتقدّمين. تظهر هذه التفاصيل على الوظائف فقط، لا على ملف الشيف الشخصي.",
            )}
          </p>
        </header>

        {loading && (
          <p className="text-stone-600 dark:text-stone-300">
            {tr("Loading...", "جاري التحميل...")}
          </p>
        )}

        {!loading && showForm && (
          <form onSubmit={save} className={`${cardClass} space-y-4`}>
            <h2 className="text-xl font-bold text-stone-900 dark:text-white">
              {profile
                ? tr("Organization details", "بيانات الجهة")
                : tr("Turn on hiring", "فعّل التوظيف")}
            </h2>
            {!profile && (
              <p className="text-sm text-stone-600 dark:text-stone-300">
                {tr(
                  "Tell us who is hiring. A KinFeast admin approves it before your jobs go public.",
                  "أخبرنا مَن يوظّف. يراجع مسؤول KinFeast الطلب قبل ظهور وظائفك للناس.",
                )}
              </p>
            )}
            <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
              {tr("Organization name", "اسم الجهة")}
              <input
                required
                value={form.orgName}
                onChange={(e) => setForm({ ...form, orgName: e.target.value })}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
              {tr("Type", "النوع")}
              <select
                value={form.orgType}
                onChange={(e) =>
                  setForm({ ...form, orgType: e.target.value as OrgType })
                }
                className={`${inputClass} mt-1`}
              >
                {ORG_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {orgLabel(t, isArabic)}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                {tr("City", "المدينة")}
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className={`${inputClass} mt-1`}
                />
              </label>
              <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
                {tr("Country", "الدولة")}
                <input
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className={`${inputClass} mt-1`}
                />
              </label>
            </div>
            <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
              {tr("Website", "الموقع")}
              <input
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://"
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className="block text-sm font-semibold text-stone-800 dark:text-stone-200">
              {tr("About", "نبذة")}
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className={`${inputClass} mt-1`}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className={primaryButton}>
                {profile
                  ? tr("Save", "حفظ")
                  : tr("Request approval", "اطلب الموافقة")}
              </button>
              {profile && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className={secondaryButton}
                >
                  {tr("Cancel", "إلغاء")}
                </button>
              )}
            </div>
          </form>
        )}

        {!loading && profile && !editing && (
          <>
            <section className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-stone-900 dark:text-white">
                    {profile.org_name}
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-stone-300">
                    {orgLabel(profile.org_type, isArabic)}
                    {profile.city ? ` · ${profile.city}` : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    profile.approved
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                      : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                  }`}
                >
                  {profile.approved
                    ? tr("Approved", "معتمد")
                    : tr("Waiting for approval", "في انتظار الموافقة")}
                </span>
              </div>
              {!profile.approved && (
                <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
                  {tr(
                    "You can prepare jobs now. They go public once an admin approves your organization.",
                    "يمكنك تجهيز وظائفك الآن. ستظهر للناس بمجرد أن يعتمد مسؤول المنصة جهتك.",
                  )}
                </p>
              )}
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={`${secondaryButton} mt-4`}
              >
                {tr("Edit details", "تعديل البيانات")}
              </button>
            </section>

            <section className={cardClass}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-stone-900 dark:text-white">
                  {tr("Your jobs", "وظائفك")}
                </h2>
                <Link to="/hiring/jobs/new" className={primaryButton}>
                  {tr("New job", "وظيفة جديدة")}
                </Link>
              </div>
              {jobs.length === 0 ? (
                <p className="mt-4 text-stone-600 dark:text-stone-300">
                  {tr("No jobs yet.", "لا توجد وظائف بعد.")}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-stone-200 dark:divide-stone-800">
                  {jobs.map((job) => (
                    <li
                      key={job.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p className="font-bold text-stone-900 dark:text-white">
                          {job.title}
                        </p>
                        <p className="text-sm text-stone-600 dark:text-stone-300">
                          {typeLabel(job.employment_type, isArabic)} ·{" "}
                          {job.status} · {job.application_count}{" "}
                          {tr("applicants", "متقدم")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/hiring/jobs/${job.id}/applicants`}
                          className={secondaryButton}
                        >
                          {tr("Applicants", "المتقدمين")}
                        </Link>
                        <Link
                          to={`/hiring/jobs/${job.id}/edit`}
                          className={secondaryButton}
                        >
                          {tr("Edit", "تعديل")}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleStatus(job)}
                          className={secondaryButton}
                        >
                          {job.status === "open"
                            ? tr("Close", "قفل")
                            : tr("Open", "فتح")}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default HiringPage;
