import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChefHat,
  Clock3,
  Eye,
  Heart,
  LoaderCircle,
  MessageSquare,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getChefAnalytics,
  getMyFollowers,
  type ChefAnalytics,
  type ChefAnalyticsPoint,
  type ChefFollower,
} from "../../api/analytics.api";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { formatCount } from "../../utils/formatCount";

// Arabic uses the singular after zero as well as after one.
const countLabel = (
  language: string,
  count: number,
  one: string,
  other: string,
) =>
  language === "ar"
    ? count === 0 || count === 1
      ? one
      : other
    : count === 1
      ? one
      : other;

const sum = (points: ChefAnalyticsPoint[] | undefined, days: number) =>
  (points ?? [])
    .slice(-days)
    .reduce((total, point) => total + point.total, 0);

function ChefDashboardPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = translations[language].chefDashboard;

  const [analytics, setAnalytics] = useState<ChefAnalytics | null>(null);
  const [followers, setFollowers] = useState<ChefFollower[]>([]);
  const [followerTotal, setFollowerTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });

    let active = true;

    getMyFollowers()
      .then((result) => {
        if (!active) return;
        setFollowers(result.followers);
        setFollowerTotal(result.total);
      })
      .catch(() => {
        // The list is optional; the dashboard still works without it.
      });

    getChefAnalytics()
      .then((result) => {
        if (active) setAnalytics(result);
      })
      .catch(() => {
        // The dashboard still works without the numbers.
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const totals = analytics?.totals;

  const stats = [
    {
      label: t.stats.viewsThisWeek,
      value: sum(analytics?.viewsByDay, 7),
      hint: t.stats.viewsAllTime.replace(
        "{count}",
        formatCount(totals?.views ?? 0),
      ),
      icon: Eye,
    },
    {
      label: t.stats.followersThisWeek,
      value: sum(analytics?.followersByDay, 7),
      hint: t.stats.followersTotal.replace(
        "{count}",
        formatCount(totals?.followers ?? 0),
      ),
      icon: Users,
    },
    {
      label: t.stats.likes,
      value: totals?.likes ?? 0,
      hint: t.stats.reviews.replace(
        "{count}",
        formatCount(totals?.reviews ?? 0),
      ),
      icon: Heart,
    },
    {
      label: t.stats.inReview,
      value: totals?.recipes_pending ?? 0,
      hint: t.stats.published.replace(
        "{count}",
        formatCount(totals?.recipes_published ?? 0),
      ),
      icon: Clock3,
    },
  ];

  const pendingRecipes =
    analytics?.recipes.filter((recipe) => recipe.status === "pending") ?? [];

  const topRecipes = (analytics?.recipes ?? [])
    .filter((recipe) => recipe.status === "published")
    .slice(0, 4);

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-10 sm:py-14">
        <div className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
              <ChefHat size={14} />
              {t.badge}
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
              {t.welcome.replace("{name}", user?.name ?? "")}
            </h1>

            <p className="mt-3 max-w-2xl text-stone-600 dark:text-stone-400">
              {(() => {
                const weekViews = sum(analytics?.viewsByDay, 7);
                const weekFollowers = sum(analytics?.followersByDay, 7);
                const viewsLabel = `${formatCount(weekViews)} ${countLabel(
                  language,
                  weekViews,
                  t.view,
                  t.views,
                )}`;
                const followersLabel = `${formatCount(
                  weekFollowers,
                )} ${countLabel(
                  language,
                  weekFollowers,
                  t.newFollower,
                  t.newFollowers,
                )}`;

                if (pendingRecipes.length === 1) {
                  return t.summaryPendingOne.replace("{views}", viewsLabel);
                }

                if (pendingRecipes.length > 1) {
                  return t.summaryPending
                    .replace("{count}", String(pendingRecipes.length))
                    .replace("{verb}", language === "ar" ? "قيد" : "are")
                    .replace("{views}", viewsLabel);
                }

                return t.summary
                  .replace("{views}", viewsLabel)
                  .replace("{followers}", followersLabel);
              })()}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/recipes/new"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
            >
              <Plus size={18} />
              {t.addRecipe}
            </Link>

            <Link
              to="/chef/analytics"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800 transition hover:border-orange-400 hover:text-orange-700 dark:border-stone-700 dark:text-stone-100"
            >
              <BarChart3 size={16} />
              {t.analytics}
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(({ label, value, hint, icon: Icon }) => (
            <div
              key={label}
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-stone-500 dark:text-stone-400">
                  {label}
                </p>

                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                  <Icon size={17} />
                </span>
              </div>

              <p className="mt-3 text-3xl font-bold text-stone-950 dark:text-white">
                {isLoading ? "—" : formatCount(value)}
              </p>

              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                {hint}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.followers.title}
            </h2>

            <span className="text-sm font-semibold text-stone-500 dark:text-stone-400">
              {t.followers.total.replace(
                "{count}",
                formatCount(followerTotal),
              )}
            </span>
          </div>

          {isLoading ? (
            <p className="mt-6 flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
              <LoaderCircle size={16} className="animate-spin" />
              {t.followers.loading}
            </p>
          ) : followers.length === 0 ? (
            <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
              {t.followers.empty}
            </p>
          ) : (
            <ul className="mt-5 flex flex-wrap gap-3">
              {followers.slice(0, 12).map((follower) => (
                <li key={follower.id}>
                  <Link
                    to={follower.username ? `/chefs/${follower.username}` : "/chefs"}
                    className="flex items-center gap-3 rounded-2xl border border-stone-100 px-3 py-2 transition-colors hover:border-orange-300 dark:border-stone-800 dark:hover:border-orange-500/40"
                  >
                    <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400">
                      {follower.profile_image ? (
                        <img
                          src={follower.profile_image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Users size={16} strokeWidth={2} />
                      )}
                    </span>
                    <span className="text-sm font-semibold text-stone-900 dark:text-white">
                      {follower.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                {t.pending.title}
              </h2>

              <Link
                to="/chef/recipes"
                className="text-sm font-semibold text-orange-700 hover:text-orange-800 dark:text-orange-400"
              >
                {t.pending.allRecipes}
              </Link>
            </div>

            {isLoading ? (
              <p className="mt-6 flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                <LoaderCircle size={16} className="animate-spin" />
                {t.pending.checking}
              </p>
            ) : pendingRecipes.length === 0 ? (
              <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
                {t.pending.empty}
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {pendingRecipes.slice(0, 5).map((recipe) => (
                  <li
                    key={recipe.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-stone-100 px-4 py-3 dark:border-stone-800"
                  >
                    <span className="min-w-0 truncate text-sm font-semibold text-stone-900 dark:text-white">
                      {recipe.title}
                    </span>

                    <Link
                      to={`/recipes/${recipe.id}/edit`}
                      className="shrink-0 text-xs font-semibold text-orange-700 hover:text-orange-800 dark:text-orange-400"
                    >
                      {t.pending.edit}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                {t.best.title}
              </h2>

              <Link
                to="/chef/analytics"
                className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:text-orange-800 dark:text-orange-400"
              >
                {t.best.seeNumbers}
                <ArrowUpRight size={14} />
              </Link>
            </div>

            {isLoading ? (
              <p className="mt-6 flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                <LoaderCircle size={16} className="animate-spin" />
                {t.best.loading}
              </p>
            ) : topRecipes.length === 0 ? (
              <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
                {t.best.empty}
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {topRecipes.map((recipe) => (
                  <li
                    key={recipe.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-stone-100 px-4 py-3 dark:border-stone-800"
                  >
                    <Link
                      to={`/recipes/${recipe.slug}`}
                      className="min-w-0 truncate text-sm font-semibold text-stone-900 hover:text-orange-700 dark:text-white dark:hover:text-orange-400"
                    >
                      {recipe.title}
                    </Link>

                    <span className="flex shrink-0 items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                      <span className="inline-flex items-center gap-1">
                        <Eye size={13} />
                        {formatCount(recipe.views)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart size={13} />
                        {formatCount(recipe.likes)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              ...t.links.myRecipes,
              icon: BookOpen,
              to: "/chef/recipes",
            },
            {
              ...t.links.reviews,
              icon: MessageSquare,
              to: "/chef/analytics",
            },
            {
              ...t.links.settings,
              icon: Settings,
              to: "/settings",
            },
          ].map(({ title, description, icon: Icon, to }) => (
            <Link
              key={title}
              to={to}
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-orange-400 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-orange-500/50"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <Icon size={21} />
              </div>

              <h2 className="mt-5 font-bold text-stone-950 dark:text-white">
                {title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">
                {description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

export default ChefDashboardPage;
