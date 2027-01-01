import { Inbox, LoaderCircle, Mail, MailOpen, Reply, Archive } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  getAdminContactMessages,
  updateAdminContactMessageStatus,
  type AdminContactMessage,
  type AdminContactStatus,
} from "../../api/admin.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useAdminText } from "../../i18n/admin";

const FILTERS: { id: AdminContactStatus | ""; label: string }[] = [
  { id: "", label: "All" },
  { id: "new", label: "New" },
  { id: "read", label: "Read" },
  { id: "replied", label: "Replied" },
  { id: "archived", label: "Archived" },
];

const STATUS_STYLES: Record<AdminContactStatus, string> = {
  new: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  read: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  replied: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  archived: "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-300",
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

function AdminMessagesPage() {
  const t = useAdminText();
  useDocumentTitle(t("Contact inbox"));

  const [filter, setFilter] = useState<AdminContactStatus | "">("");
  const [messages, setMessages] = useState<AdminContactMessage[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async (status: AdminContactStatus | "") => {
    setIsLoading(true);
    setError("");

    try {
      const inbox = await getAdminContactMessages(status);

      setMessages(inbox.messages);

      const nextCounts: Record<string, number> = {};

      for (const row of inbox.counts) {
        nextCounts[row.status] = row.count;
      }

      setCounts(nextCounts);
    } catch {
      setError("We couldn't load the contact inbox.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const setStatus = async (id: string, status: AdminContactStatus) => {
    setBusyId(id);

    try {
      const updated = await updateAdminContactMessageStatus(id, status);

      setMessages((current) =>
        filter && filter !== updated.status
          ? current.filter((message) => message.id !== id)
          : current.map((message) =>
              message.id === id ? { ...message, status: updated.status } : message,
            ),
      );

      setCounts((current) => {
        const next = { ...current };
        const previous = messages.find((message) => message.id === id);

        if (previous && previous.status !== updated.status) {
          next[previous.status] = Math.max(0, (next[previous.status] ?? 1) - 1);
          next[updated.status] = (next[updated.status] ?? 0) + 1;
        }

        return next;
      });
    } catch {
      setError("We couldn't update that message.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-950 dark:text-white">
            {t("Contact inbox")}
          </h1>

          <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
            {t("Everything people send through the contact form.")}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
          <Inbox size={16} />
          {counts.new ?? 0} waiting
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id || "all"}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              filter === item.id
                ? "border-orange-600 bg-orange-700 text-white"
                : "border-stone-200 bg-white text-stone-600 hover:border-orange-300 hover:text-orange-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"
            }`}
          >
            {t(item.label)}
            {item.id ? (
              <span className="ml-2 text-xs opacity-70">
                {counts[item.id] ?? 0}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {isLoading ? (
        <div className="flex items-center gap-3 rounded-3xl border border-stone-200 bg-white p-8 text-sm text-stone-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
          <LoaderCircle size={18} className="animate-spin" />
          {t("Loading messages...")}
        </div>
      ) : messages.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-700 dark:bg-stone-900">
          <Mail size={26} className="mx-auto text-stone-400" />

          <p className="mt-3 font-semibold text-stone-900 dark:text-white">
            {t("Nothing here")}
          </p>

          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {t("Messages from the contact form land in this inbox.")}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {messages.map((message) => {
            const isOpen = openId === message.id;

            return (
              <li
                key={message.id}
                className="rounded-3xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(isOpen ? null : message.id);

                    if (!isOpen && message.status === "new") {
                      void setStatus(message.id, "read");
                    }
                  }}
                  className="flex w-full items-start justify-between gap-4 p-5 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-900 dark:text-white">
                        {message.subject}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[message.status]}`}
                      >
                        {message.status}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-sm text-stone-500 dark:text-stone-400">
                      {message.name} · {message.email}
                    </p>
                  </div>

                  <span className="shrink-0 text-xs text-stone-400 dark:text-stone-500">
                    {formatDate(message.created_at)}
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-stone-100 px-5 pb-5 pt-4 dark:border-stone-800">
                    <p className="whitespace-pre-wrap text-sm leading-6 text-stone-700 dark:text-stone-300">
                      {message.message}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href={`mailto:${message.email}?subject=${encodeURIComponent(
                          `Re: ${message.subject}`,
                        )}`}
                        onClick={() => {
                          void setStatus(message.id, "replied");
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-800"
                      >
                        <Reply size={15} />
                        {t("Reply by email")}
                      </a>

                      <button
                        type="button"
                        disabled={busyId === message.id}
                        onClick={() => void setStatus(message.id, "read")}
                        className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:text-stone-200"
                      >
                        <MailOpen size={15} />
                        {t("Mark read")}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === message.id}
                        onClick={() => void setStatus(message.id, "archived")}
                        className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:text-stone-200"
                      >
                        <Archive size={15} />
                        {t("Archive")}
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
  );
}

export default AdminMessagesPage;
