import {
  BookOpen,
  ChefHat,
  Eye,
  Heart,
  LoaderCircle,
  MessageSquare,
  Star,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getChefAnalytics,
  type ChefAnalytics,
  type ChefAnalyticsPoint,
} from "../../api/analytics.api";
import { countryName } from "../../data/countries";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { formatCount } from "../../utils/formatCount";

const shortDay = (day: string, language: string) => {
  const date = new Date(`${day}T00:00:00`);

  return date.toLocaleDateString(language === "ar" ? "ar-EG" : "en", {
    month: "short",
    day: "numeric",
  });
};

function BarSeries({
  points,
  label,
  language,
  last30DaysLabel,
}: {
  points: ChefAnalyticsPoint[];
  label: string;
  language: string;
  last30DaysLabel: string;
}) {
  const max = Math.max(1, ...points.map((point) => point.total));
  const last = points.slice(-14);

  return (
    <div>
      <div className="flex items-end justify-between">
        <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
          {label}
        </p>

        <p className="text-xs text-stone-500 dark:text-stone-400">
          {last30DaysLabel.replace(
            "{count}",
            formatCount(
              points.reduce((total, point) => total + point.total, 0),
            ),
          )}
        </p>
      </div>

      <div className="mt-4 flex h-32 items-end gap-1.5">
        {last.map((point) => (
          <div
            key={point.day}
            className="group flex flex-1 flex-col items-center justify-end"
            title={`${shortDay(point.day, language)}: ${point.total}`}
          >
            <div
              className="w-full rounded-t-md bg-orange-500/80 transition group-hover:bg-orange-600"
              style={{
                height: `${Math.max(3, (point.total / max) * 100)}%`,
              }}
            />
          </div>
        ))}
      </div>

      <div className="mt-2 flex justify-between text-[11px] text-stone-400 dark:text-stone-500">
        <span>{last.length ? shortDay(last[0].day, language) : ""}</span>
        <span>
          {last.length ? shortDay(last[last.length - 1].day, language) : ""}
        </span>
      </div>
    </div>
  );
}

function ChefAnalyticsPage() {
  const { language } = useLanguage();
  const t = translations[language].chefAnalytics;

  useDocumentTitle(t.title);

  const [analytics, setAnalytics] = useState<ChefAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0 });

    let active = true;

    getChefAnalytics()
      .then((result) => {
        if (active) setAnalytics(result);
      })
      .catch(() => {
        if (active) setError(t.error);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t.error]);

  const totals = analytics?.totals;

  const stats = [
    {
      label: t.stats.profileViews,
      value: totals?.profile_views ?? 0,
      hint: t.stats.profileViews30d.replace(
        "{count}",
        formatCount(totals?.profile_views_30d ?? 0),
      ),
      icon: Eye,
    },
    {
      label: t.stats.followers,
      value: totals?.followers ?? 0,
      hint: t.stats.followersHint,
      icon: Users,
    },
    {
      label: t.stats.recipeViews,
      value: totals?.views ?? 0,
      hint: t.stats.recipeViewsHint,
      icon: BookOpen,
    },
    {
      label: t.stats.likes,
      value: totals?.likes ?? 0,
      hint: t.stats.likesHint,
      icon: Heart,
    },
    {
      label: t.stats.reviews,
      value: totals?.reviews ?? 0,
      hint: t.stats.reviewsHint,
      icon: MessageSquare,
    },
    {
      label: t.stats.averageRating,
      value: totals?.average_rating ?? "—",
      hint: t.stats.averageRatingHint,
      icon: Star,
    },
  ];

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-10 sm:py-14">
        <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
              <ChefHat size={14} />
              {t.badge}
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
              {t.title}
            </h1>

            <p className="mt-3 max-w-2xl text-stone-600 dark:text-stone-400">
              {t.subtitle}
            </p>
          </div>

          <Link
            to="/chef/recipes"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800 transition hover:border-orange-400 hover:text-orange-700 dark:border-stone-700 dark:text-stone-100 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
          >
            <BookOpen size={16} />
            {t.myRecipes}
          </Link>
        </div>

        {isLoading && (
          <div className="flex items-center gap-3 rounded-3xl border border-stone-200 bg-white p-8 text-stone-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
            <LoaderCircle size={18} className="animate-spin" />
            {t.loading}
          </div>
        )}

        {!isLoading && error && (
          <p
            role="alert"
            className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
          >
            {error}
          </p>
        )}

        {!isLoading && !error && analytics && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                    {typeof value === "number" ? formatCount(value) : value}
                  </p>

                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    {hint}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
                <BarSeries
                  points={analytics.viewsByDay}
                  label={t.charts.recipeViews}
                  language={language}
                  last30DaysLabel={t.charts.last30Days}
                />
              </section>

              <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
                <BarSeries
                  points={analytics.profileViewsByDay}
                  label={t.charts.profileVisits}
                  language={language}
                  last30DaysLabel={t.charts.last30Days}
                />
              </section>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {t.categories.title}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.categories.subtitle}
                </p>

                {analytics.topCategories.length === 0 ? (
                  <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
                    {t.categories.empty}
                  </p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {analytics.topCategories.map((category) => (
                      <li
                        key={category.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-stone-100 px-4 py-3 dark:border-stone-800"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-stone-900 dark:text-white">
                            {category.name}
                          </span>
                          <span className="text-xs text-stone-500 dark:text-stone-400">
                            {formatCount(category.recipes)}{" "}
                            {category.recipes === 1 ||
                            (language === "ar" && category.recipes === 0)
                              ? t.categories.recipe
                              : t.categories.recipes}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                          <span className="inline-flex items-center gap-1">
                            <Eye size={13} />
                            {formatCount(category.views)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart size={13} />
                            {formatCount(category.likes)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {t.audience.title}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.audience.subtitle}
                </p>

                {analytics.audienceByCountry.length === 0 ? (
                  <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
                    {t.audience.empty}
                  </p>
                ) : (
                  <ul className="mt-5 space-y-2.5">
                    {analytics.audienceByCountry.map((row) => {
                      const top = analytics.audienceByCountry[0]?.views || 1;
                      const width = Math.max(
                        6,
                        Math.round((row.views / top) * 100),
                      );

                      return (
                        <li key={row.country}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold text-stone-800 dark:text-stone-200">
                              {countryName(row.country, language)}
                            </span>
                            <span className="tabular-nums text-stone-500 dark:text-stone-400">
                              {formatCount(row.views)}
                            </span>
                          </div>

                          <div className="mt-1 h-2 w-full rounded-full bg-stone-100 dark:bg-stone-800">
                            <div
                              className="h-2 rounded-full bg-orange-500/80"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            <section className="mt-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {t.recipes.title}
                </h2>

                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {t.recipes.counts
                    .replace(
                      "{published}",
                      formatCount(totals?.recipes_published ?? 0),
                    )
                    .replace(
                      "{pending}",
                      formatCount(totals?.recipes_pending ?? 0),
                    )}
                </span>
              </div>

              {analytics.recipes.length === 0 ? (
                <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
                  {t.recipes.empty}
                </p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="text-xs uppercase tracking-wide text-stone-400 dark:text-stone-500">
                        <th className="pb-3 font-semibold">
                          {t.recipes.columns.recipe}
                        </th>
                        <th className="pb-3 font-semibold">
                          {t.recipes.columns.status}
                        </th>
                        <th className="pb-3 text-right font-semibold">
                          {t.recipes.columns.views}
                        </th>
                        <th className="pb-3 text-right font-semibold">
                          {t.recipes.columns.likes}
                        </th>
                        <th className="pb-3 text-right font-semibold">
                          {t.recipes.columns.reviews}
                        </th>
                        <th className="pb-3 text-right font-semibold">
                          {t.recipes.columns.rating}
                        </th>
                        <th className="pb-3 pl-4 font-semibold">
                          {t.recipes.columns.countries}
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {analytics.recipes.map((recipe) => (
                        <tr key={recipe.id}>
                          <td className="py-3 pr-4">
                            <Link
                              to={`/recipes/${recipe.slug}`}
                              className="font-semibold text-stone-900 hover:text-orange-700 dark:text-white dark:hover:text-orange-400"
                            >
                              {recipe.title}
                            </Link>
                          </td>
                          <td className="py-3 pr-4 text-stone-500 dark:text-stone-400">
                            {recipe.status === "published"
                              ? t.recipes.status.published
                              : recipe.status === "pending"
                                ? t.recipes.status.pending
                                : recipe.status}
                          </td>
                          <td className="py-3 text-right tabular-nums text-stone-700 dark:text-stone-300">
                            {formatCount(recipe.views)}
                          </td>
                          <td className="py-3 text-right tabular-nums text-stone-700 dark:text-stone-300">
                            {formatCount(recipe.likes)}
                          </td>
                          <td className="py-3 text-right tabular-nums text-stone-700 dark:text-stone-300">
                            {formatCount(recipe.reviews)}
                          </td>
                          <td className="py-3 text-right tabular-nums text-stone-700 dark:text-stone-300">
                            {recipe.average_rating ?? "—"}
                          </td>
                          <td className="py-3 pl-4 text-xs text-stone-500 dark:text-stone-400">
                            {recipe.countries.length === 0
                              ? "—"
                              : recipe.countries
                                  .map(
                                    (entry) =>
                                      `${countryName(entry.country, language)} ${formatCount(entry.views)}`,
                                  )
                                  .join(" · ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default ChefAnalyticsPage;
