import {
  AlertTriangle,
  LoaderCircle,
  Mail,
  Search,
  Send,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import apiClient from "../../api/client";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";

interface Subscriber {
  id: string;
  email: string;
  source: string;
  created_at: string;
}

interface NewsletterResponse {
  subscribers: Subscriber[];
  total: number;
  last7Days: number;
  last30Days: number;
}

const content = {
  en: {
    badge: "Audience",
    docTitle: "Newsletter | KinFeast Admin",
    title: "Newsletter",
    subtitle: "Everyone who joined the list from the footer or a page form.",
    stats: { total: "Subscribers", week: "Last 7 days", month: "Last 30 days" },
    search: "Search by email",
    head: ["Email", "Source", "Joined"],
    empty: "No one has subscribed yet.",
    loading: "Loading...",
    failed: "Unable to load subscribers.",
    noMatches: "No subscriber matches that search.",
    compose: {
      title: "Send a newsletter",
      subtitle:
        "Arabic first, then English in the same message. Nothing leaves until you confirm.",
      subjectAr: "Arabic subject",
      bodyAr: "Arabic message",
      subjectEn: "English subject",
      bodyEn: "English message",
      subjectPlaceholder: "وصفة الأسبوع: كرات اللحم بالصوص",
      bodyPlaceholder: "اكتب رسالتك هنا. اترك سطرًا فارغًا بين الفقرات.",
      testTitle: "Send a test first",
      testHint: "Use an address you own, with a +tag so it is easy to spot.",
      testPlaceholder: "you+newsletter@gmail.com",
      testButton: "Send test",
      sendButton: "Send to the list",
      recipients: "{count} subscribers will receive it.",
      confirmTitle: "Send to every subscriber?",
      confirmBody:
        "This goes to {count} addresses right now and cannot be undone.",
      confirmButton: "Yes, send to {count} subscribers",
      cancel: "Cancel",
      invalid:
        "Write the Arabic subject and message first; they are the ones that always go out.",
      testing: "Sending the test...",
      testSent: "Test message sent to {email}.",
      sending: "Sending to the list...",
      sent: "Sent to {sent} addresses. {failed} failed.",
      failedToSend: "The message could not be sent.",
    },
  },
  ar: {
    badge: "الجمهور",
    docTitle: "القائمة البريدية | إدارة KinFeast",
    title: "القائمة البريدية",
    subtitle: "كل من انضم إلى القائمة من الفوتر أو من نموذج في الصفحات.",
    stats: { total: "المشتركون", week: "آخر ٧ أيام", month: "آخر ٣٠ يومًا" },
    search: "ابحث بالبريد الإلكتروني",
    head: ["البريد الإلكتروني", "المصدر", "تاريخ الانضمام"],
    empty: "لا يوجد مشتركون بعد.",
    loading: "جارٍ التحميل...",
    failed: "تعذّر تحميل المشتركين.",
    noMatches: "لا يوجد مشترك مطابق لهذا البحث.",
    compose: {
      title: "إرسال رسالة بريدية",
      subtitle:
        "العربية أولًا ثم الإنجليزية في الرسالة نفسها، ولا يُرسل شيء قبل تأكيدك.",
      subjectAr: "الموضوع بالعربية",
      bodyAr: "نص الرسالة بالعربية",
      subjectEn: "الموضوع بالإنجليزية",
      bodyEn: "نص الرسالة بالإنجليزية",
      subjectPlaceholder: "وصفة الأسبوع: كرات اللحم بالصوص",
      bodyPlaceholder: "اكتب رسالتك هنا. اترك سطرًا فارغًا بين الفقرات.",
      testTitle: "أرسل نسخة تجريبية أولًا",
      testHint: "استخدم بريدًا تملكه مع إضافة +tag ليسهل تمييزه.",
      testPlaceholder: "you+newsletter@gmail.com",
      testButton: "إرسال تجريبي",
      sendButton: "إرسال إلى القائمة",
      recipients: "سيصل إلى {count} مشتركًا.",
      confirmTitle: "إرسال إلى كل المشتركين؟",
      confirmBody: "سيذهب الآن إلى {count} عنوانًا، ولا يمكن التراجع بعدها.",
      confirmButton: "نعم، أرسل إلى {count} مشتركًا",
      cancel: "إلغاء",
      invalid: "اكتب الموضوع والنص بالعربية أولًا، فهما اللذان يُرسلان دائمًا.",
      testing: "جارٍ إرسال النسخة التجريبية...",
      testSent: "أُرسلت النسخة التجريبية إلى {email}.",
      sending: "جارٍ الإرسال إلى القائمة...",
      sent: "أُرسلت إلى {sent} عنوانًا، وفشل {failed}.",
      failedToSend: "تعذّر إرسال الرسالة.",
    },
  },
} as const;

function AdminNewsletterPage() {
  const { language } = useLanguage();
  const t = content[language];

  useDocumentTitle(t.docTitle);

  const [data, setData] = useState<NewsletterResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const [subjectAr, setSubjectAr] = useState("");
  const [subjectEn, setSubjectEn] = useState("");
  const [bodyAr, setBodyAr] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [testTo, setTestTo] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [notice, setNotice] = useState("");
  const [sendError, setSendError] = useState("");

  useEffect(() => {
    let cancelled = false;

    apiClient
      .get("/admin/newsletter")
      .then((response) => {
        if (!cancelled) setData(response.data);
      })
      .catch(() => {
        if (!cancelled) setError(t.failed);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [t.failed]);

  const rows = useMemo(() => {
    const list = data?.subscribers ?? [];
    const term = query.trim().toLowerCase();

    return term
      ? list.filter((subscriber) => subscriber.email.toLowerCase().includes(term))
      : list;
  }, [data, query]);

  const dateFormat = new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", {
    dateStyle: "medium",
  });

  const total = data?.total ?? 0;
  const countLabel = (template: string, count: number): string =>
    template.replace("{count}", new Intl.NumberFormat(language === "ar" ? "ar" : "en").format(count));

  const draftReady = subjectAr.trim().length >= 3 && bodyAr.trim().length >= 10;

  const sendTest = async () => {
    setNotice("");
    setSendError("");

    if (!draftReady) {
      setSendError(t.compose.invalid);
      return;
    }

    if (!testTo.trim()) {
      setSendError(t.compose.testPlaceholder);
      return;
    }

    setIsTesting(true);

    try {
      const response = await apiClient.post("/admin/newsletter/send", {
        mode: "test",
        to: testTo.trim(),
        subjectAr: subjectAr.trim(),
        subjectEn: subjectEn.trim(),
        bodyAr: bodyAr.trim(),
        bodyEn: bodyEn.trim(),
      });

      setNotice(
        (response.data?.message as string) ||
          t.compose.testSent.replace("{email}", testTo.trim()),
      );
    } catch (requestError) {
      const message =
        (requestError as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ?? t.compose.failedToSend;

      setSendError(message);
    } finally {
      setIsTesting(false);
    }
  };

  const sendToAll = async () => {
    setNotice("");
    setSendError("");
    setIsSending(true);

    try {
      const response = await apiClient.post("/admin/newsletter/send", {
        mode: "all",
        confirm: true,
        subjectAr: subjectAr.trim(),
        subjectEn: subjectEn.trim(),
        bodyAr: bodyAr.trim(),
        bodyEn: bodyEn.trim(),
      });

      const result = response.data?.result as
        | { sent: number; failed: number }
        | undefined;

      setNotice(
        t.compose.sent
          .replace("{sent}", String(result?.sent ?? 0))
          .replace("{failed}", String(result?.failed ?? 0)),
      );
      setIsConfirming(false);
    } catch (requestError) {
      const message =
        (requestError as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ?? t.compose.failedToSend;

      setSendError(message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-72px)] bg-stone-100 dark:bg-stone-950">
      <div className="mx-auto max-w-[1600px] p-5 sm:p-7 lg:p-8">
        <section className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300">
            <Mail size={14} />
            {t.badge}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-3xl">
            {t.title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
            {t.subtitle}
          </p>
        </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: t.stats.total, value: data?.total ?? 0 },
          { label: t.stats.week, value: data?.last7Days ?? 0 },
          { label: t.stats.month, value: data?.last30Days ?? 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-stone-500 dark:text-stone-400">
                {stat.label}
              </p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <Mail size={17} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-stone-950 dark:text-white">
              {isLoading ? "—" : new Intl.NumberFormat(language === "ar" ? "ar" : "en").format(stat.value)}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-stone-950 dark:text-white">
              <Send size={18} />
              {t.compose.title}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
              {t.compose.subtitle}
            </p>
          </div>
          <span className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
            {countLabel(t.compose.recipients, total)}
          </span>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div dir="rtl" className="space-y-3">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-200">
              {t.compose.subjectAr}
              <input
                value={subjectAr}
                onChange={(event) => setSubjectAr(event.target.value)}
                placeholder={t.compose.subjectPlaceholder}
                maxLength={160}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
              />
            </label>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-200">
              {t.compose.bodyAr}
              <textarea
                value={bodyAr}
                onChange={(event) => setBodyAr(event.target.value)}
                placeholder={t.compose.bodyPlaceholder}
                rows={8}
                maxLength={5000}
                className="mt-1 w-full resize-y rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm leading-7 text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
              />
            </label>
          </div>

          <div dir="ltr" className="space-y-3">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-200">
              {t.compose.subjectEn}
              <input
                value={subjectEn}
                onChange={(event) => setSubjectEn(event.target.value)}
                placeholder="Recipe of the week: meatballs in sauce"
                maxLength={160}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
              />
            </label>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-200">
              {t.compose.bodyEn}
              <textarea
                value={bodyEn}
                onChange={(event) => setBodyEn(event.target.value)}
                placeholder="Write the English message here. Leave a blank line between paragraphs."
                rows={8}
                maxLength={5000}
                className="mt-1 w-full resize-y rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm leading-7 text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
              />
            </label>
          </div>
        </div>

        <div className="mt-5 grid gap-4 rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/40 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
              {t.compose.testTitle}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {t.compose.testHint}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={testTo}
                onChange={(event) => setTestTo(event.target.value)}
                placeholder={t.compose.testPlaceholder}
                dir="ltr"
                className="min-w-[220px] flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => void sendTest()}
                disabled={isTesting || isSending}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-white disabled:opacity-60 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                {isTesting ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                {isTesting ? t.compose.testing : t.compose.testButton}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 lg:items-end">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {countLabel(t.compose.recipients, total)}
            </p>
            <button
              type="button"
              onClick={() => {
                setNotice("");
                setSendError("");

                if (!draftReady) {
                  setSendError(t.compose.invalid);
                  return;
                }

                setIsConfirming(true);
              }}
              disabled={isTesting || isSending}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60"
            >
              {isSending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
              {isSending ? t.compose.sending : t.compose.sendButton}
            </button>
          </div>
        </div>

        {notice ? (
          <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            {notice}
          </p>
        ) : null}

        {sendError ? (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {sendError}
          </p>
        ) : null}
      </section>

      <section className="mt-4 rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4 dark:border-stone-800">
          <label className="flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 dark:border-stone-700">
            <Search size={16} className="text-stone-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search}
              className="w-56 bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-400 dark:text-white"
            />
          </label>
        </div>

        {isLoading ? (
          <p className="flex items-center gap-2 p-6 text-sm text-stone-500 dark:text-stone-400">
            <LoaderCircle size={16} className="animate-spin" />
            {t.loading}
          </p>
        ) : error ? (
          <p className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
            {(data?.subscribers.length ?? 0) === 0 ? t.empty : t.noMatches}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">
                  {t.head.map((cell) => (
                    <th key={cell} className="px-4 py-3 text-start font-semibold">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((subscriber) => (
                  <tr
                    key={subscriber.id}
                    className="border-t border-stone-100 dark:border-stone-800"
                  >
                    <td className="px-4 py-3 font-medium text-stone-900 dark:text-white">
                      {subscriber.email}
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-stone-300">
                      {subscriber.source}
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-stone-300">
                      {dateFormat.format(new Date(subscriber.created_at))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>

      {isConfirming ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900">
            <div className="flex items-start justify-between gap-4">
              <h3 className="flex items-center gap-2 text-lg font-bold text-stone-950 dark:text-white">
                <AlertTriangle size={18} className="text-orange-600" />
                {t.compose.confirmTitle}
              </h3>
              <button
                type="button"
                onClick={() => setIsConfirming(false)}
                aria-label={t.compose.cancel}
                className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
              {countLabel(t.compose.confirmBody, total)}
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsConfirming(false)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                {t.compose.cancel}
              </button>
              <button
                type="button"
                onClick={() => void sendToAll()}
                disabled={isSending}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60"
              >
                {isSending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                {countLabel(t.compose.confirmButton, total)}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export default AdminNewsletterPage;
