import { Eye, Heart, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  deleteRecipe,
  getMyRecipes,
  type ChefRecipeSummary,
} from "../../api/chef-recipes.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { getCardImageSources } from "../../utils/cardImage";
import { formatCount } from "../../utils/formatCount";

const STATUS_STYLES: Record<string, string> = {
  pending:
    "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  published:
    "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  rejected: "bg-rose-500/10 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
};

function MyRecipesPage() {
  const { language } = useLanguage();
  const t = translations[language].myRecipes;

  useDocumentTitle(t.docTitle);

  const [recipes, setRecipes] = useState<ChefRecipeSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      setRecipes(await getMyRecipes());
    } catch {
      setError(t.error);
    } finally {
      setIsLoading(false);
    }
  }, [t.error]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    void load();
  }, [load]);

  const statusLabel = (status: string) =>
    status === "published"
      ? t.statusPublished
      : status === "rejected"
        ? t.statusRejected
        : t.statusPending;

  const handleDelete = async (recipe: ChefRecipeSummary) => {
    if (!window.confirm(t.confirmDelete)) return;

    setDeletingId(recipe.id);

    try {
      await deleteRecipe(recipe.id);
      setRecipes((current) => current.filter((item) => item.id !== recipe.id));
    } catch {
      setError(t.error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-10 sm:py-14">
        <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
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
            to="/recipes/new"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
          >
            <Plus size={18} />
            {t.add}
          </Link>
        </div>

        {isLoading && (
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {t.loading}
          </p>
        )}

        {!isLoading && error && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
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

        {!isLoading && !error && recipes.length === 0 && (
          <div className="rounded-3xl border border-dashed border-stone-300 p-10 text-center dark:border-stone-700">
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              {t.emptyTitle}
            </h2>

            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              {t.emptyText}
            </p>

            <Link
              to="/recipes/new"
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
            >
              <Plus size={18} />
              {t.emptyCta}
            </Link>
          </div>
        )}

        {!isLoading && !error && recipes.length > 0 && (
          <ul className="space-y-4">
            {recipes.map((recipe) => {
              const image = getCardImageSources(recipe.recipe_image ?? "");

              return (
                <li
                  key={recipe.id}
                  className="flex flex-col gap-4 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-stone-100 dark:bg-stone-800 sm:h-24 sm:w-32">
                    {recipe.recipe_image ? (
                      <img
                        src={image.src}
                        srcSet={image.srcSet}
                        sizes="128px"
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          STATUS_STYLES[recipe.status] ?? STATUS_STYLES.pending
                        }`}
                      >
                        {statusLabel(recipe.status)}
                      </span>

                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        {recipe.category_name}
                      </span>
                    </div>

                    <h2 className="mt-2 truncate text-lg font-bold text-stone-950 dark:text-white">
                      {recipe.title}
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-stone-500 dark:text-stone-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Heart size={14} />
                        {formatCount(recipe.like_count)} {t.likes}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <MessageCircle size={14} />
                        {formatCount(recipe.review_count)} {t.reviews}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Eye size={14} />
                        {formatCount(recipe.view_count)} {t.views}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {recipe.status === "published" && (
                      <Link
                        to={`/recipes/${recipe.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                      >
                        <Eye size={14} />
                        {t.view}
                      </Link>
                    )}

                    <Link
                      to={`/recipes/${recipe.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                    >
                      <Pencil size={14} />
                      {t.edit}
                    </Link>

                    <button
                      type="button"
                      onClick={() => void handleDelete(recipe)}
                      disabled={deletingId === recipe.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 size={14} />
                      {deletingId === recipe.id ? t.deleting : t.delete}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}

export default MyRecipesPage;
