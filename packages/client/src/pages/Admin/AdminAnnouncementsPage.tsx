import { LoaderCircle, Megaphone, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import apiClient from "../../api/client";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";

interface Announcement {
  id: string;
  title: string;
  message: string;
  created_at: string;
  recipients: number;
}

const content = {
  en: {
    badge: "Communication",
    docTitle: "Announcements | KinFeast Admin",
    title: "Announcements",
    subtitle:
      "Send a short message to every client and chef. It lands in their notifications box.",
    formTitle: "New announcement",
    titleLabel: "Title",
    titlePlaceholder: "Scheduled maintenance on Sunday",
    messageLabel: "Message",
    messagePlaceholder: "What is changing, and when.",
    send: "Send to everyone",
    sending: "Sending...",
    sent: "Sent to {count} accounts.",
    failed: "Unable to send the announcement.",
    historyTitle: "Sent announcements",
    empty: "No announcements sent yet.",
    recipients: "{count} recipients",
    recipientOne: "1 recipient",
    loading: "Loading...",
    invalid: "Write a title and a message first.",
  },
  ar: {
    badge: "التواصل",
    docTitle: "الإعلانات | إدارة KinFeast",
    title: "الإعلانات",
    subtitle:
      "أرسل رسالة قصيرة إلى كل العملاء والشيفات، وتظهر في صندوق الإشعارات لديهم.",
    formTitle: "إعلان جديد",
    titleLabel: "العنوان",
    titlePlaceholder: "صيانة مجدولة يوم الأحد",
    messageLabel: "الرسالة",
    messagePlaceholder: "ما الذي سيتغير ومتى.",
    send: "إرسال للجميع",
    sending: "جارٍ الإرسال...",
    sent: "أُرسل إلى {count} حسابًا.",
    failed: "تعذّر إرسال الإعلان.",
    historyTitle: "الإعلانات المرسلة",
    empty: "لم يُرسل أي إعلان بعد.",
    recipients: "{count} مستلمًا",
    recipientOne: "مستلم واحد",
    loading: "جارٍ التحميل...",
    invalid: "اكتب عنوانًا ورسالة أولًا.",
  },
} as const;

function AdminAnnouncementsPage() {
  const { language } = useLanguage();
  const t = content[language];

  useDocumentTitle(t.docTitle);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await apiClient.get("/admin/announcements");
      setAnnouncements(response.data.announcements ?? []);
    } catch {
      setError(t.failed);
    } finally {
      setIsLoading(false);
    }
  }, [t.failed]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    if (title.trim().length < 3 || message.trim().length < 3) {
      setError(t.invalid);
      return;
    }

    setIsSending(true);
    setError("");
    setNotice("");

    try {
      const response = await apiClient.post("/admin/announcements", {
        title: title.trim(),
        message: message.trim(),
      });

      setNotice(t.sent.replace("{count}", String(response.data.recipients ?? 0)));
      setTitle("");
      setMessage("");
      await load();
    } catch {
      setError(t.failed);
    } finally {
      setIsSending(false);
    }
  };

  const dateFormat = new Intl.DateTimeFormat(language === "ar" ? "ar" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="min-h-[calc(100vh-72px)] bg-stone-100 dark:bg-stone-950">
      <div className="mx-auto max-w-[1600px] p-5 sm:p-7 lg:p-8">
      <section className="mb-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300">
          <Megaphone size={14} />
          {t.badge}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-3xl">
          {t.title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
          {t.subtitle}
        </p>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-stone-950 dark:text-white">
          <Megaphone size={18} />
          {t.formTitle}
        </h2>

        <label htmlFor="announcement-title" className="mt-4 block text-sm font-medium text-stone-700 dark:text-stone-200">
          {t.titleLabel}
        </label>
        <input
          id="announcement-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          placeholder={t.titlePlaceholder}
          className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
        />

        <label htmlFor="announcement-message" className="mt-4 block text-sm font-medium text-stone-700 dark:text-stone-200">
          {t.messageLabel}
        </label>
        <textarea
          id="announcement-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={1000}
          rows={3}
          placeholder={t.messagePlaceholder}
          className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
        />

        <button
          type="button"
          onClick={() => void send()}
          disabled={isSending}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60"
        >
          <Send size={16} />
          {isSending ? t.sending : t.send}
        </button>

        {notice && (
          <p className="mt-3 rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-200">
            {notice}
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h2 className="border-b border-stone-100 p-5 text-base font-bold text-stone-950 dark:border-stone-800 dark:text-white sm:px-6">
          {t.historyTitle}
        </h2>

        {isLoading ? (
          <p className="flex items-center gap-2 p-6 text-sm text-stone-500 dark:text-stone-400">
            <LoaderCircle size={16} className="animate-spin" />
            {t.loading}
          </p>
        ) : announcements.length === 0 ? (
          <p className="p-6 text-sm text-stone-500 dark:text-stone-400">{t.empty}</p>
        ) : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {announcements.map((announcement) => (
              <li key={announcement.id} className="p-5">
                <p className="font-semibold text-stone-900 dark:text-white">
                  {announcement.title}
                </p>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
                  {announcement.message}
                </p>
                <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                  {dateFormat.format(new Date(announcement.created_at))} ·{" "}
                  {announcement.recipients === 1
                    ? t.recipientOne
                    : t.recipients.replace(
                        "{count}",
                        String(announcement.recipients),
                      )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </div>
  );
}

export default AdminAnnouncementsPage;
