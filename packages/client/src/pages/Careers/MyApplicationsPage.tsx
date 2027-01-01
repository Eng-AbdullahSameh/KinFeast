import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getMyApplications,
  withdrawApplication,
  type MyApplication,
} from "../../api/careers.api";
import {
  cardClass,
  formatDate,
  primaryButton,
  secondaryButton,
  StatusBadge,
  useTr,
} from "../../components/careers/ui";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

function MyApplicationsPage() {
  const { tr, isArabic } = useTr();
  useDocumentTitle(tr("My applications | KinFeast", "طلباتي | KinFeast"));
  const [items, setItems] = useState<MyApplication[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setItems(await getMyApplications());
  }
  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-stone-50 px-4 py-10 dark:bg-stone-950"
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-white">
          {tr("My applications", "طلباتي")}
        </h1>
        {loading && <p className="text-stone-600 dark:text-stone-300">...</p>}
        {!loading && items.length === 0 && (
          <div className={cardClass}>
            <p className="text-stone-600 dark:text-stone-300">
              {tr("You have not applied to any job yet.", "لم تتقدّم على أي وظيفة بعد.")}
            </p>
            <Link to="/careers" className={`${primaryButton} mt-4`}>
              {tr("Browse jobs", "عرض الوظائف")}
            </Link>
          </div>
        )}
        {items.map((a) => (
          <div
            key={a.id}
            className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}
          >
            <div>
              <Link
                to={`/careers/${a.slug}`}
                className="font-bold text-stone-900 hover:text-orange-700 dark:text-white"
              >
                {a.title}
              </Link>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                {a.org_name} · {formatDate(a.created_at, isArabic)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={a.status} />
              {["submitted", "viewed", "shortlisted"].includes(a.status) && (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={async () => {
                    await withdrawApplication(a.id);
                    await load();
                  }}
                >
                  {tr("Withdraw", "سحب")}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyApplicationsPage;
