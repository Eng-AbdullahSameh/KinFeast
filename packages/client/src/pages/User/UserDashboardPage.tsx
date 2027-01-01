import { Bookmark, Briefcase, Star, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { getMyApplications, type MyApplication } from "../../api/careers.api";
import {
  getMyFavorites,
  getMyFollowing,
  getMyReviews,
  type FollowedChef,
  type MyReview,
} from "../../api/me.api";
import type { Recipe } from "../../api/recipes.api";
import {
  deleteRecipeReview,
  updateRecipeReview,
} from "../../api/recipe-details.api";
import RecipeCard from "../../components/recipes/RecipeCard";
import { StarRating } from "../../features/recipe-details/components/StarRating";
import { formatRecipeDate } from "../../features/recipe-details/utils";
import { useAuth } from "../../hooks/useAuth";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { getAvatarImageSrc } from "../../utils/cardImage";
import { formatCount } from "../../utils/formatCount";
import { getCardEngagement } from "../../utils/cardEngagement";

type TabKey = "favorites" | "reviews" | "following" | "applications";

function UserDashboardPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = translations[language].dashboard;

  useDocumentTitle(t.docTitle);

  const [tab, setTab] = useState<TabKey>("favorites");

  const [favorites, setFavorites] = useState<Recipe[]>([]);
  const [reviews, setReviews] = useState<MyReview[]>([]);
  const [following, setFollowing] = useState<FollowedChef[]>([]);
  const [applications, setApplications] = useState<MyApplication[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(0);
  const [editComment, setEditComment] = useState("");
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const [favoriteResult, reviewResult, followingResult, applicationResult] =
      await Promise.allSettled([
        getMyFavorites(),
        getMyReviews(),
        getMyFollowing(),
        getMyApplications(),
      ]);

    if (favoriteResult.status === "fulfilled") {
      setFavorites(favoriteResult.value);
    }
    if (reviewResult.status === "fulfilled") {
      setReviews(reviewResult.value);
    }
    if (followingResult.status === "fulfilled") {
      setFollowing(followingResult.value);
    }
    if (applicationResult.status === "fulfilled") {
      setApplications(applicationResult.value);
    }

    if (
      favoriteResult.status === "rejected" &&
      reviewResult.status === "rejected" &&
      followingResult.status === "rejected" &&
      applicationResult.status === "rejected"
    ) {
      setError(t.error);
    }

    setIsLoading(false);
  }, [t.error]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    void load();
  }, [load]);

  const counts = useMemo(
    () => ({
      favorites: favorites.length,
      reviews: reviews.length,
      following: following.length,
      applications: applications.length,
    }),
    [favorites, reviews, following, applications],
  );

  const startEditing = (review: MyReview) => {
    setEditingId(String(review.id));
    setEditRating(review.rating);
    setEditComment(review.comment ?? "");
    setNotice("");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditRating(0);
    setEditComment("");
  };

  const saveReview = async (review: MyReview) => {
    if (!editRating) return;

    setIsSavingReview(true);

    try {
      const updated = await updateRecipeReview(
        review.recipe_id,
        review.id,
        editRating,
        editComment,
      );

      setReviews((current) =>
        current.map((item) =>
          String(item.id) === String(review.id)
            ? { ...item, rating: updated.rating, comment: updated.comment }
            : item,
        ),
      );
      setNotice(t.reviewUpdated);
      cancelEditing();
    } catch {
      setError(t.error);
    } finally {
      setIsSavingReview(false);
    }
  };

  const removeReview = async (review: MyReview) => {
    if (!window.confirm(t.confirmDeleteReview)) return;

    try {
      await deleteRecipeReview(review.recipe_id, review.id);
      setReviews((current) =>
        current.filter((item) => String(item.id) !== String(review.id)),
      );
      setNotice(t.reviewDeleted);
    } catch {
      setError(t.error);
    }
  };

  const applicationStatusLabel = (status: string) =>
    status === "submitted"
      ? t.statusSubmitted
      : status === "viewed"
        ? t.statusViewed
        : status === "shortlisted"
          ? t.statusShortlisted
          : status === "rejected"
            ? t.statusRejected
            : status === "hired"
              ? t.statusHired
              : t.statusWithdrawn;

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: "favorites", label: t.tabFavorites, count: counts.favorites },
    { key: "reviews", label: t.tabReviews, count: counts.reviews },
    { key: "following", label: t.tabFollowing, count: counts.following },
    {
      key: "applications",
      label: t.tabApplications,
      count: counts.applications,
    },
  ];

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-10 sm:py-14">
        <div className="mb-8">
          <span className="inline-flex rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
            {t.badge}
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
            {t.greeting}, {user?.name}.
          </h1>

          <p className="mt-3 max-w-2xl text-stone-600 dark:text-stone-400">
            {t.subtitle}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.badge}
          className="flex flex-wrap gap-2 rounded-2xl border border-stone-200 bg-white p-1.5 dark:border-stone-800 dark:bg-stone-900"
        >
          {tabs.map((item) => {
            const isActive = tab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setTab(item.key);
                  setNotice("");
                }}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-orange-700 text-white"
                    : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
                }`}
              >
                {item.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                  }`}
                >
                  {formatCount(item.count)}
                </span>
              </button>
            );
          })}
        </div>

        {isLoading && (
          <p className="mt-8 text-sm text-stone-500 dark:text-stone-400">
            {t.loading}
          </p>
        )}

        {!isLoading && error && (
          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-xl border border-red-300 px-4 py-2 font-semibold transition hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/40"
            >
              {t.retry}
            </button>
          </div>
        )}

        {!isLoading && notice && (
          <p
            role="status"
            className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            {notice}
          </p>
        )}

        {!isLoading && tab === "favorites" && (
          <section className="mt-8">
            {favorites.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
                <Bookmark
                  size={26}
                  className="mx-auto text-stone-400 dark:text-stone-500"
                />

                <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-white">
                  {t.emptyFavoritesTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.emptyFavoritesText}
                </p>

                <Link
                  to="/recipes"
                  className="mt-5 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
                >
                  {t.browseRecipes}
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    engagement={getCardEngagement(recipe)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {!isLoading && tab === "reviews" && (
          <section className="mt-8">
            {reviews.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
                <Star
                  size={26}
                  className="mx-auto text-stone-400 dark:text-stone-500"
                />

                <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-white">
                  {t.emptyReviewsTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.emptyReviewsText}
                </p>

                <Link
                  to="/recipes"
                  className="mt-5 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
                >
                  {t.browseRecipes}
                </Link>
              </div>
            ) : (
              <ul className="space-y-4">
                {reviews.map((review) => {
                  const isEditing = editingId === String(review.id);

                  return (
                    <li
                      key={review.id}
                      className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                    >
                      <div className="flex gap-4">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-stone-100 dark:bg-stone-800">
                          {review.recipe_image ? (
                            <img
                              src={review.recipe_image}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : null}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <Link
                                to={`/recipes/${review.recipe_slug}`}
                                className="font-bold text-stone-950 transition hover:text-orange-700 dark:text-white dark:hover:text-orange-400"
                              >
                                {review.recipe_title}
                              </Link>

                              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                                {formatRecipeDate(review.created_at, language)}
                              </p>
                            </div>

                            {!isEditing && (
                              <StarRating value={review.rating} size={16} />
                            )}
                          </div>

                          {isEditing ? (
                            <div className="mt-4">
                              <StarRating
                                value={editRating}
                                size={24}
                                interactive
                                onChange={setEditRating}
                              />

                              <textarea
                                value={editComment}
                                onChange={(event) =>
                                  setEditComment(event.target.value)
                                }
                                rows={3}
                                aria-label={t.tabReviews}
                                className="mt-3 w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
                              />

                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => void saveReview(review)}
                                  disabled={!editRating || isSavingReview}
                                  className="rounded-xl bg-orange-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-800 disabled:opacity-60"
                                >
                                  {isSavingReview ? t.savingReview : t.saveReview}
                                </button>

                                <button
                                  type="button"
                                  onClick={cancelEditing}
                                  className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 transition hover:border-stone-300 dark:border-stone-700 dark:text-stone-300"
                                >
                                  {t.cancelReview}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              {review.comment && (
                                <p className="mt-3 text-sm leading-6 text-stone-600 dark:text-stone-300">
                                  {review.comment}
                                </p>
                              )}

                              <div className="mt-4 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditing(review)}
                                  className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                                >
                                  {t.editReview}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void removeReview(review)}
                                  className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                                >
                                  {t.deleteReview}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {!isLoading && tab === "following" && (
          <section className="mt-8">
            {following.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
                <Users
                  size={26}
                  className="mx-auto text-stone-400 dark:text-stone-500"
                />

                <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-white">
                  {t.emptyFollowingTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.emptyFollowingText}
                </p>

                <Link
                  to="/chefs"
                  className="mt-5 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
                >
                  {t.meetChefs}
                </Link>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {following.map((chef) => (
                  <li
                    key={chef.id}
                    className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-orange-500/10">
                        {chef.profile_image ? (
                          <img
                            src={getAvatarImageSrc(chef.profile_image, 96)}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-bold text-stone-950 dark:text-white">
                          {chef.name}
                        </p>

                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {formatCount(chef.recipe_count)} {t.recipesLabel}
                        </p>
                      </div>
                    </div>

                    {chef.bio && (
                      <p className="mt-3 line-clamp-2 text-sm text-stone-600 dark:text-stone-300">
                        {chef.bio}
                      </p>
                    )}

                    {chef.username && (
                      <Link
                        to={`/chefs/${chef.username}`}
                        className="mt-4 inline-flex rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                      >
                        {t.viewChef}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {!isLoading && tab === "applications" && (
          <section className="mt-8">
            {applications.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
                <Briefcase
                  size={26}
                  className="mx-auto text-stone-400 dark:text-stone-500"
                />

                <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-white">
                  {t.emptyApplicationsTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.emptyApplicationsText}
                </p>

                <Link
                  to="/careers"
                  className="mt-5 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
                >
                  {t.openRoles}
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {applications.map((application) => (
                  <li
                    key={application.id}
                    className="flex flex-col gap-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/careers/${application.slug}`}
                        className="font-bold text-stone-950 transition hover:text-orange-700 dark:text-white dark:hover:text-orange-400"
                      >
                        {application.title}
                      </Link>

                      <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
                        {application.org_name}
                      </p>

                      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                        {t.applied}:{" "}
                        {formatRecipeDate(application.created_at, language)}
                      </p>
                    </div>

                    <span className="inline-flex w-fit rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                      {applicationStatusLabel(application.status)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

export default UserDashboardPage;
