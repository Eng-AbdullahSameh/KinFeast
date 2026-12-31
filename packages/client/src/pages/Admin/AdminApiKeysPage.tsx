import { KeyRound, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { getAdminApiKeys, type AdminApiKey } from "../../api/apiKeys.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { formatCount } from "../../utils/formatCount";

const content = {
  en: {
    docTitle: "API keys | KinFeast Admin",
    title: "API keys",
    subtitle:
      "Every key issued on KinFeast, with the requests it made today and in total.",
    stats: {
      total: "Keys",
      active: "Active",
      today: "Requests today",
      allTime: "Requests all time",
    },
    head: [
      "Name",
      "Owner",
      "Key",
      "Plan",
      "Created",
      "Last used",
      "Today",
      "Total",
      "Status",
    ],
    active: "Active",
    revoked: "Revoked",
    never: "Never",
    empty: "No keys have been created yet.",
    loading: "Loading...",
    failed: "Unable to load API keys.",
  },
  ar: {
    docTitle: "مفاتيح الـ API | إدارة KinFeast",
    title: "مفاتيح الـ API",
    subtitle:
      "كل مفتاح صادر على KinFeast، مع عدد الطلبات التي أجراها اليوم وإجمالًا.",
    stats: {
      total: "المفاتيح",
      active: "النشطة",
      today: "طلبات اليوم",
      allTime: "إجمالي الطلبات",
    },
    head: [
      "الاسم",
      "المالك",
      "المفتاح",
      "الخطة",
      "تاريخ الإنشاء",
      "آخر استخدام",
      "اليوم",
      "الإجمالي",
      "الحالة",
    ],
    active: "نشط",
    revoked: "ملغى",
    never: "لم يُستخدم",
    empty: "لم يُنشأ أي مفتاح بعد.",
    loading: "جارٍ التحميل...",
    failed: "تعذّر تحميل المفاتيح.",
  },
} as const;

const formatDate = (value: string | null, language: string): string => {
  if (!value) return "";

  return new Intl.DateTimeFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
  }).format(new Date(value));
};

function AdminApiKeysPage() {
  const { language } = useLanguage();
  const t = content[language];

  useDocumentTitle(t.docTitle);

  const [keys, setKeys] = useState<AdminApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    getAdminApiKeys()
      .then((loaded) => {
        if (active) setKeys(loaded);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const activeKeys = keys.filter((key) => !key.revoked_at).length;
  const requestsToday = keys.reduce((sum, key) => sum + key.used_today, 0);
  const requestsAllTime = keys.reduce((sum, key) => sum + key.total_requests, 0);

  const cardClass =
    "rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900";

  return (
    <div className="space-y-5 p-4 sm:p-8">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-stone-900 dark:text-white">
          <KeyRound size={22} />
          {t.title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
          {t.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: t.stats.total, value: keys.length },
          { label: t.stats.active, value: activeKeys },
          { label: t.stats.today, value: requestsToday },
          { label: t.stats.allTime, value: requestsAllTime },
        ].map((stat) => (
          <div key={stat.label} className={cardClass}>
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              {stat.label}
            </p>

            <p className="mt-1 text-2xl font-extrabold text-stone-900 dark:text-white">
              {formatCount(stat.value)}
            </p>
          </div>
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
          <LoaderCircle size={16} className="animate-spin" />
          <span>{t.loading}</span>
        </div>
      )}

      {failed && (
        <p
          role="alert"
          className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300"
        >
          {t.failed}
        </p>
      )}

      {!isLoading && !failed && keys.length === 0 && (
        <p className={`${cardClass} text-sm text-stone-600 dark:text-stone-400`}>
          {t.empty}
        </p>
      )}

      {!isLoading && keys.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 dark:border-stone-800">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead className="bg-stone-100 dark:bg-stone-800">
              <tr>
                {t.head.map((cell) => (
                  <th
                    key={cell}
                    scope="col"
                    className="px-3 py-2.5 text-start text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-stone-300"
                  >
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {keys.map((key) => (
                <tr
                  key={key.id}
                  className="border-t border-stone-200 dark:border-stone-800"
                >
                  <td className="px-3 py-3 font-semibold text-stone-900 dark:text-white">
                    {key.name}
                  </td>
                  <td className="px-3 py-3 text-stone-600 dark:text-stone-300">
                    {key.owner_name}
                    <span className="block text-xs text-stone-500 dark:text-stone-400">
                      {key.owner_email}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-stone-600 dark:text-stone-300">
                    {key.key_prefix}...
                  </td>
                  <td className="px-3 py-3 text-stone-600 dark:text-stone-300">
                    {key.plan}
                  </td>
                  <td className="px-3 py-3 text-stone-600 dark:text-stone-300">
                    {formatDate(key.created_at, language)}
                  </td>
                  <td className="px-3 py-3 text-stone-600 dark:text-stone-300">
                    {key.last_used_at
                      ? formatDate(key.last_used_at, language)
                      : t.never}
                  </td>
                  <td className="px-3 py-3 text-stone-600 dark:text-stone-300">
                    {formatCount(key.used_today)} / {formatCount(key.daily_limit)}
                  </td>
                  <td className="px-3 py-3 text-stone-600 dark:text-stone-300">
                    {formatCount(key.total_requests)}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        key.revoked_at
                          ? "bg-stone-200 text-stone-700 dark:bg-stone-700 dark:text-stone-200"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      {key.revoked_at ? t.revoked : t.active}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminApiKeysPage;
