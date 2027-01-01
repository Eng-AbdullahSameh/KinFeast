import { Bell, Briefcase, ChefHat, Megaphone, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "../../api/notifications.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { getAvatarImageSrc } from "../../utils/cardImage";

type FilterKey = "all" | "unread";

function relativeTime(value: string, locale: string) {
  const then = new Date(value).getTime();

  if (Number.isNaN(then)) return "";

  const seconds = Math.round((then - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  if (Math.abs(seconds) < 60) return formatter.format(seconds, "second");
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, "day");

  return new Date(value).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function NotificationsPage() {
  const { language } = useLanguage();
  const t = translations[language].notifications;
  const navigate = useNavigate();

  useDocumentTitle(t.docTitle);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const locale = language === "ar" ? "ar" : "en";

  const load = useCallback(
    async (nextFilter: FilterKey) => {
      setIsLoading(true);
      setError("");

      try {
        const page = await getNotifications({ unreadOnly: nextFilter === "unread" });
        setItems(page.notifications);
        setUnread(page.unread);
        setHasMore(page.hasMore);
      } catch {
        setError(t.error);
      } finally {
        setIsLoading(false);
      }
    },
    [t.error],
  );

  useEffect(() => {
    window.scrollTo({ top: 0 });
    void load(filter);
  }, [filter, load]);

  const loadMore = async () => {
    const oldest = items[items.length - 1];
    if (!oldest) return;

    setIsLoadingMore(true);

    try {
      const page = await getNotifications({
        unreadOnly: filter === "unread",
        before: oldest.id,
      });
      setItems((current) => [...current, ...page.notifications]);
      setHasMore(page.hasMore);
    } catch {
      setError(t.error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setUnread(0);
      setItems((current) =>
        current.map((item) => ({
          ...item,
          read_at: item.read_at ?? new Date().toISOString(),
        })),
      );
      if (filter === "unread") setItems([]);
    } catch {
      setError(t.error);
    }
  };

  const targetFor = (item: AppNotification) => {
    const meta = item.metadata ?? {};

    switch (item.type) {
      case "recipe_approved":
      case "recipe_rejected":
        if (item.type === "recipe_rejected") return "/chef/recipes";
        return meta.recipeSlug ? `/recipes/${meta.recipeSlug}` : "/chef/recipes";
      case "application_status":
        return "/my-applications";
      default:
        return "/notifications";
    }
  };

  const open = async (item: AppNotification) => {
    const target = targetFor(item);

    if (!item.read_at) {
      try {
        const remaining = await markNotificationRead(item.id);
        setUnread(remaining);
        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? { ...entry, read_at: new Date().toISOString() }
              : entry,
          ),
        );
      } catch {
        /* Still navigate; the badge corrects itself on the next load. */
      }
    }

    navigate(target);
  };

  const describe = (item: AppNotification) => {
    const meta = item.metadata ?? {};
    const recipe = meta.recipeTitle ?? "";

    switch (item.type) {
      case "announcement":
        return meta.title ?? "";
      case "recipe_approved":
        return t.recipeApproved(recipe);
      case "recipe_rejected":
        return t.recipeRejected(recipe);
      case "application_status":
        return t.applicationStatus(
          meta.jobTitle ?? "",
          t.statuses[meta.status ?? ""] ?? meta.status ?? "",
        );
      default:
        return "";
    }
  };

  const iconFor = (item: AppNotification) => {
    switch (item.type) {
      case "announcement":
        return <Megaphone size={18} strokeWidth={2} />;
      case "recipe_approved":
        return <ChefHat size={18} strokeWidth={2} />;
      case "recipe_rejected":
        return <XCircle size={18} strokeWidth={2} />;
      case "application_status":
        return <Briefcase size={18} strokeWidth={2} />;
      default:
        return <Bell size={18} strokeWidth={2} />;
    }
  };

  return (
    <div className="page-container py-12 sm:py-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-400">
            <Bell size={14} strokeWidth={2} />
            {t.badge}
          </span>

          <h1 className="mt-4 text-3xl font-bold text-stone-900 dark:text-white sm:text-4xl">
            {t.title}
          </h1>

          <p className="mt-2 max-w-xl text-sm text-stone-600 dark:text-stone-400">
            {t.subtitle}
          </p>
        </div>

        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:bg-orange-500/10 dark:hover:text-orange-400"
          >
            {t.markAllRead}
          </button>
        )}
      </header>

      <div className="mt-8 inline-flex rounded-full bg-stone-100 p-1 dark:bg-stone-800">
        {(["all", "unread"] as FilterKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              filter === key
                ? "bg-white text-stone-900 shadow-sm dark:bg-stone-900 dark:text-white"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
            }`}
          >
            {key === "all" ? t.filterAll : t.filterUnread}
            {key === "unread" && unread > 0 ? ` (${unread})` : ""}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="mt-10 text-sm text-stone-500 dark:text-stone-400">{t.loading}</p>
      ) : error ? (
        <div className="mt-10 rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-900">
          <p className="text-sm text-stone-600 dark:text-stone-300">{error}</p>
          <button
            type="button"
            onClick={() => void load(filter)}
            className="mt-4 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-stone-900"
          >
            {t.retry}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-700 dark:bg-stone-900">
          <Bell
            size={28}
            strokeWidth={1.5}
            className="mx-auto text-stone-400 dark:text-stone-500"
          />
          <h2 className="mt-4 text-lg font-semibold text-stone-900 dark:text-white">
            {filter === "unread" ? t.emptyUnreadTitle : t.emptyTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600 dark:text-stone-400">
            {filter === "unread" ? t.emptyUnreadBody : t.emptyBody}
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => void open(item)}
                className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-start transition-colors ${
                  item.read_at
                    ? "border-stone-200 bg-white hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-700"
                    : "border-orange-200 bg-orange-50/60 hover:border-orange-300 dark:border-orange-500/30 dark:bg-orange-500/5"
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400">
                  {item.actor_image ? (
                    <img
                      src={getAvatarImageSrc(item.actor_image, 64)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    iconFor(item)
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-stone-900 dark:text-stone-100">
                    {describe(item)}
                  </span>
                  {item.type === "announcement" && item.metadata?.message && (
                    <span className="mt-1 block text-sm text-stone-600 dark:text-stone-300">
                      {item.metadata.message}
                    </span>
                  )}
                  <span className="mt-1 block text-xs text-stone-500 dark:text-stone-400">
                    {relativeTime(item.created_at, locale)}
                  </span>
                </span>

                {!item.read_at && (
                  <span
                    aria-label={t.unreadLabel}
                    className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange-600"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {hasMore && !isLoading && items.length > 0 && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={isLoadingMore}
            className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:text-stone-200"
          >
            {isLoadingMore ? t.loading : t.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
