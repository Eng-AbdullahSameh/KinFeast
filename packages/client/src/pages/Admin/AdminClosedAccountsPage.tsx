import { LoaderCircle, RotateCcw, Trash2, UserX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import apiClient from "../../api/client";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { formatCount } from "../../utils/formatCount";

interface ClosedAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  deletion_requested_at: string;
  created_at: string;
  recipe_count: number;
  review_count: number;
  collection_count: number;
}

const content = {
  en: {
    docTitle: "Closed accounts | KinFeast Admin",
    title: "Closed accounts",
    subtitle:
      "Accounts whose owner asked to leave. They cannot sign in. Restoring brings the account back; finishing removes it and everything it owns for good.",
    loading: "Loading...",
    failed: "Unable to load closed accounts.",
    empty: "No account has asked to be closed.",
    badge: "Accounts",
    requested: "Asked on",
    joined: "Joined",
    owned: (recipes: number, reviews: number, collections: number) =>
      `${formatCount(recipes)} recipes · ${formatCount(reviews)} reviews · ${formatCount(collections)} collections`,
    restore: "Restore",
    restoring: "Restoring...",
    finish: "Finish deletion",
    finishing: "Deleting...",
    confirm: "This cannot be undone. Type the account email to confirm:",
    confirmMismatch: "That does not match the account email.",
    restored: "Account restored.",
    finished: "Account deleted.",
    daysLeft: (days: number) => `${days} days left in the restore window`,
    windowOver: "Restore window over",
  },
  ar: {
    docTitle: "الحسابات المغلقة | إدارة KinFeast",
    title: "الحسابات المغلقة",
    subtitle:
      "حسابات طلب أصحابها المغادرة، ولا يمكنهم تسجيل الدخول. الاستعادة ترجع الحساب، والإتمام يحذفه وكل ما يملكه نهائيًا.",
    loading: "جارٍ التحميل...",
    failed: "تعذّر تحميل الحسابات المغلقة.",
    empty: "لا يوجد حساب طلب الإغلاق.",
    badge: "الحسابات",
    requested: "تاريخ الطلب",
    joined: "تاريخ الانضمام",
    owned: (recipes: number, reviews: number, collections: number) =>
      `${formatCount(recipes)} وصفة · ${formatCount(reviews)} تقييم · ${formatCount(collections)} مجموعة`,
    restore: "استعادة",
    restoring: "جارٍ الاستعادة...",
    finish: "إتمام الحذف",
    finishing: "جارٍ الحذف...",
    confirm: "لا يمكن التراجع. اكتب بريد الحساب للتأكيد:",
    confirmMismatch: "البريد غير مطابق.",
    restored: "تمت استعادة الحساب.",
    finished: "تم حذف الحساب.",
    daysLeft: (days: number) => `باقي ${days} يومًا في نافذة الاستعادة`,
    windowOver: "انتهت نافذة الاستعادة",
  },
} as const;

function AdminClosedAccountsPage() {
  const { language } = useLanguage();
  const t = content[language];

  useDocumentTitle(t.docTitle);

  const [accounts, setAccounts] = useState<ClosedAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiClient.get("/admin/closed-accounts");
      setAccounts(response.data.accounts ?? []);
    } catch {
      setError(t.failed);
    } finally {
      setIsLoading(false);
    }
  }, [t.failed]);

  useEffect(() => {
    void load();
  }, [load]);

  const restore = async (account: ClosedAccount) => {
    setBusyId(account.id);
    setError("");
    setNotice("");

    try {
      await apiClient.post(`/admin/closed-accounts/${account.id}/restore`);
      setNotice(t.restored);
      await load();
    } catch {
      setError(t.failed);
    } finally {
      setBusyId(null);
    }
  };

  const finish = async (account: ClosedAccount) => {
    if (confirmEmail.trim().toLowerCase() !== account.email.toLowerCase()) {
      setError(t.confirmMismatch);
      return;
    }

    setBusyId(account.id);
    setError("");
    setNotice("");

    try {
      await apiClient.delete(`/admin/closed-accounts/${account.id}`);
      setNotice(t.finished);
      setConfirmId(null);
      setConfirmEmail("");
      await load();
    } catch {
      setError(t.failed);
    } finally {
      setBusyId(null);
    }
  };

  const dateFormat = new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", {
    dateStyle: "medium",
  });

  const daysSince = (value: string) =>
    Math.floor((Date.now() - new Date(value).getTime()) / 86400000);

  return (
    <main className="min-h-[calc(100vh-72px)] bg-stone-100 dark:bg-stone-950">
      <div className="mx-auto max-w-[1600px] p-5 sm:p-7 lg:p-8">
      <section className="mb-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300">
          <UserX size={14} />
          {t.badge}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-3xl">
          {t.title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
          {t.subtitle}
        </p>
      </section>

      {notice && (
        <p className="rounded-xl bg-stone-100 px-4 py-3 text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-200">
          {notice}
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
          <LoaderCircle size={16} className="animate-spin" />
          {t.loading}
        </p>
      ) : accounts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400">
          <UserX size={24} className="mx-auto mb-3 text-stone-400" />
          {t.empty}
        </p>
      ) : (
        <ul className="space-y-3">
          {accounts.map((account) => {
            const days = daysSince(account.deletion_requested_at);
            const remaining = 30 - days;

            return (
              <li
                key={account.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900 dark:text-white">
                      {account.name}{" "}
                      <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                        {account.email} · {account.role}
                      </span>
                    </p>

                    <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                      {t.requested}{" "}
                      {dateFormat.format(new Date(account.deletion_requested_at))} ·{" "}
                      {remaining > 0 ? t.daysLeft(remaining) : t.windowOver}
                    </p>

                    <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                      {t.owned(
                        account.recipe_count,
                        account.review_count,
                        account.collection_count,
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void restore(account)}
                      disabled={busyId === account.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 dark:bg-white dark:text-stone-900"
                    >
                      <RotateCcw size={14} />
                      {busyId === account.id ? t.restoring : t.restore}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmId(
                          confirmId === account.id ? null : account.id,
                        );
                        setConfirmEmail("");
                        setError("");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-300 px-4 py-2 text-xs font-semibold text-red-700 dark:border-red-500/40 dark:text-red-400"
                    >
                      <Trash2 size={14} />
                      {t.finish}
                    </button>
                  </div>
                </div>

                {confirmId === account.id && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50/60 p-4 dark:border-red-500/30 dark:bg-red-500/5">
                    <p className="text-sm text-stone-700 dark:text-stone-200">
                      {t.confirm} <strong>{account.email}</strong>
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <input
                        value={confirmEmail}
                        onChange={(event) => setConfirmEmail(event.target.value)}
                        className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-red-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void finish(account)}
                        disabled={busyId === account.id}
                        className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {busyId === account.id ? t.finishing : t.finish}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </main>
  );
}

export default AdminClosedAccountsPage;
