import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  createJob,
  EMPLOYMENT_TYPES,
  getApiErrorMessage,
  getMyJob,
  updateJob,
  type EmploymentType,
} from "../../api/careers.api";
import {
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
  typeLabel,
  useTr,
} from "../../components/careers/ui";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

function JobFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tr, isArabic } = useTr();
  useDocumentTitle(tr("Job | KinFeast", "وظيفة | KinFeast"));

  const [form, setForm] = useState({
    title: "",
    description: "",
    requirements: "",
    employmentType: "full_time" as EmploymentType,
    location: "",
    isRemote: false,
    salaryMin: "",
    salaryMax: "",
    salaryCurrency: "EGP",
    status: "open" as "draft" | "open" | "closed",
    closesAt: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getMyJob(id)
      .then((j) =>
        setForm({
          title: j.title,
          description: j.description,
          requirements: j.requirements ?? "",
          employmentType: j.employment_type,
          location: j.location ?? "",
          isRemote: j.is_remote,
          salaryMin: j.salary_min != null ? String(j.salary_min) : "",
          salaryMax: j.salary_max != null ? String(j.salary_max) : "",
          salaryCurrency: j.salary_currency ?? "EGP",
          status: j.status,
          closesAt: j.closes_at ? j.closes_at.slice(0, 10) : "",
        }),
      )
      .catch(() => setError(tr("Job not found.", "الوظيفة غير موجودة.")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const payload = {
      ...form,
      salaryMin: form.salaryMin === "" ? null : form.salaryMin,
      salaryMax: form.salaryMax === "" ? null : form.salaryMax,
      closesAt: form.closesAt === "" ? null : form.closesAt,
    };
    try {
      if (id) await updateJob(id, payload);
      else await createJob(payload);
      navigate("/hiring");
    } catch (err) {
      setError(getApiErrorMessage(err, tr("Could not save.", "تعذّر الحفظ.")));
    } finally {
      setSaving(false);
    }
  }

  const label = "block text-sm font-semibold text-stone-800 dark:text-stone-200";

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 px-4 py-10 dark:bg-stone-950"
    >
      <form onSubmit={submit} className={`${cardClass} mx-auto max-w-3xl space-y-4`}>
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">
          {id ? tr("Edit job", "تعديل الوظيفة") : tr("New job", "وظيفة جديدة")}
        </h1>
        <label className={label}>
          {tr("Title", "العنوان")}
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className={label}>
          {tr("Description", "الوصف")}
          <textarea
            required
            rows={6}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className={label}>
          {tr("Requirements", "المطلوب")}
          <textarea
            rows={4}
            value={form.requirements}
            onChange={(e) => setForm({ ...form, requirements: e.target.value })}
            className={`${inputClass} mt-1`}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            {tr("Type", "النوع")}
            <select
              value={form.employmentType}
              onChange={(e) =>
                setForm({
                  ...form,
                  employmentType: e.target.value as EmploymentType,
                })
              }
              className={`${inputClass} mt-1`}
            >
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {typeLabel(t, isArabic)}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {tr("Location", "المكان")}
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className={`${inputClass} mt-1`}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold text-stone-800 dark:text-stone-200">
          <input
            type="checkbox"
            checked={form.isRemote}
            onChange={(e) => setForm({ ...form, isRemote: e.target.checked })}
            className="h-4 w-4 accent-orange-700"
          />
          {tr("Remote friendly", "يدعم العمل عن بُعد")}
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}>
            {tr("Salary from", "الراتب من")}
            <input
              type="number"
              min={0}
              value={form.salaryMin}
              onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
              className={`${inputClass} mt-1`}
            />
          </label>
          <label className={label}>
            {tr("Salary to", "الراتب إلى")}
            <input
              type="number"
              min={0}
              value={form.salaryMax}
              onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
              className={`${inputClass} mt-1`}
            />
          </label>
          <label className={label}>
            {tr("Currency", "العملة")}
            <input
              maxLength={3}
              value={form.salaryCurrency}
              onChange={(e) =>
                setForm({ ...form, salaryCurrency: e.target.value })
              }
              className={`${inputClass} mt-1`}
            />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            {tr("Status", "الحالة")}
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as "draft" | "open" | "closed",
                })
              }
              className={`${inputClass} mt-1`}
            >
              <option value="open">{tr("Open", "مفتوحة")}</option>
              <option value="draft">{tr("Draft", "مسودة")}</option>
              <option value="closed">{tr("Closed", "مقفولة")}</option>
            </select>
          </label>
          <label className={label}>
            {tr("Closing date (optional)", "تاريخ الإغلاق (اختياري)")}
            <input
              type="date"
              value={form.closesAt}
              onChange={(e) => setForm({ ...form, closesAt: e.target.value })}
              className={`${inputClass} mt-1`}
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={primaryButton}>
            {tr("Save", "حفظ")}
          </button>
          <Link to="/hiring" className={secondaryButton}>
            {tr("Cancel", "إلغاء")}
          </Link>
        </div>
      </form>
    </div>
  );
}

export default JobFormPage;
