import { ArrowLeft, FolderPlus, Globe2, Lock, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  createCollection,
  deleteCollection,
  getCollection,
  getMyCollections,
  removeRecipeFromCollection,
  updateCollection,
  type Collection,
  type CollectionRecipe,
} from "../../api/collections.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { getCardImageSources } from "../../utils/cardImage";

function CollectionsPage() {
  const { language } = useLanguage();
  const t = translations[language].collections;

  useDocumentTitle(t.docTitle);

  const [collections, setCollections] = useState<Collection[]>([]);
  const [selected, setSelected] = useState<Collection | null>(null);
  const [recipes, setRecipes] = useState<CollectionRecipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      setCollections(await getMyCollections());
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

  const openCollection = async (collection: Collection) => {
    setSelected(collection);
    setRecipes([]);
    setIsDetailLoading(true);
    setNotice("");

    try {
      const detail = await getCollection(collection.id);
      setSelected(detail.collection);
      setRecipes(detail.recipes);
    } catch {
      setError(t.error);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const submitNew = async () => {
    if (!name.trim()) return;

    setIsSaving(true);
    setError("");

    try {
      const created = await createCollection({
        name: name.trim(),
        description: description.trim() || undefined,
        isPublic,
      });

      setName("");
      setDescription("");
      setIsPublic(false);
      setIsCreating(false);
      await load();
      await openCollection(created);
    } catch (creationError) {
      setError(creationError instanceof Error ? creationError.message : t.error);
    } finally {
      setIsSaving(false);
    }
  };

  const togglePublic = async () => {
    if (!selected) return;

    try {
      const updated = await updateCollection(selected.id, {
        isPublic: !selected.is_public,
      });
      setSelected({ ...selected, ...updated });
      setCollections((current) =>
        current.map((entry) =>
          entry.id === updated.id ? { ...entry, ...updated } : entry,
        ),
      );
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : t.error);
    }
  };

  const removeCollection = async () => {
    if (!selected) return;
    if (!window.confirm(t.deleteConfirm)) return;

    try {
      await deleteCollection(selected.id);
      setSelected(null);
      setRecipes([]);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t.error);
    }
  };

  const removeRecipe = async (recipe: CollectionRecipe) => {
    if (!selected) return;

    try {
      await removeRecipeFromCollection(selected.id, recipe.id);
      setRecipes((current) => current.filter((entry) => entry.id !== recipe.id));
      setCollections((current) =>
        current.map((entry) =>
          entry.id === selected.id
            ? {
                ...entry,
                recipe_count: Math.max((entry.recipe_count ?? 1) - 1, 0),
              }
            : entry,
        ),
      );
      setNotice(t.removeRecipe);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : t.error);
    }
  };

  if (selected) {
    return (
      <div className="page-container py-12 sm:py-16">
        <button
          type="button"
          onClick={() => {
            setSelected(null);
            setRecipes([]);
            setNotice("");
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 transition-colors hover:text-orange-700 dark:text-stone-400 dark:hover:text-orange-400"
        >
          <ArrowLeft size={16} strokeWidth={2} className="rtl:rotate-180" />
          {t.back}
        </button>

        <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold text-stone-900 dark:text-white sm:text-4xl">
                {selected.name}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                {selected.is_public ? <Globe2 size={13} /> : <Lock size={13} />}
                {selected.is_public ? t.publicBadge : t.privateBadge}
              </span>
            </div>

            {selected.description && (
              <p className="mt-2 max-w-xl text-sm text-stone-600 dark:text-stone-400">
                {selected.description}
              </p>
            )}

            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              {t.recipesCount(recipes.length)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={togglePublic}
              className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
            >
              {selected.is_public ? t.privateBadge : t.publicBadge}
            </button>

            <button
              type="button"
              onClick={removeCollection}
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-red-500/10"
            >
              <Trash2 size={15} strokeWidth={2} />
              {t.delete}
            </button>
          </div>
        </header>

        {notice && (
          <p className="mt-4 rounded-xl bg-stone-100 px-4 py-2 text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-200">
            {notice}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}

        {isDetailLoading ? (
          <p className="mt-10 text-sm text-stone-500 dark:text-stone-400">
            {t.loading}
          </p>
        ) : recipes.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-700 dark:bg-stone-900">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {t.emptyCollection}
            </p>
            <Link
              to="/recipes"
              className="mt-4 inline-block rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-stone-900"
            >
              {t.browseRecipes}
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => (
              <li
                key={recipe.id}
                className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900"
              >
                <Link to={`/recipes/${recipe.slug}`} className="shrink-0">
                  {recipe.recipe_image ? (
                    <img
                      src={getCardImageSources(recipe.recipe_image).src}
                      alt=""
                      className="h-16 w-16 rounded-xl object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="block h-16 w-16 rounded-xl bg-stone-100 dark:bg-stone-800" />
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/recipes/${recipe.slug}`}
                    className="line-clamp-2 text-sm font-semibold text-stone-900 hover:text-orange-700 dark:text-white dark:hover:text-orange-400"
                  >
                    {recipe.title}
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => void removeRecipe(recipe)}
                  aria-label={t.removeRecipeLabel(recipe.title)}
                  className="rounded-full p-2 text-stone-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-stone-400 dark:hover:bg-red-500/10"
                >
                  <Trash2 size={16} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="page-container py-12 sm:py-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-400">
            <FolderPlus size={14} strokeWidth={2} />
            {t.badge}
          </span>

          <h1 className="mt-4 text-3xl font-bold text-stone-900 dark:text-white sm:text-4xl">
            {t.title}
          </h1>

          <p className="mt-2 max-w-xl text-sm text-stone-600 dark:text-stone-400">
            {t.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating((current) => !current)}
          className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-700 dark:bg-white dark:text-stone-900"
        >
          {t.newCollection}
        </button>
      </header>

      {isCreating && (
        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <label htmlFor="collection-name" className="block text-sm font-medium text-stone-700 dark:text-stone-200">
            {t.nameLabel}
          </label>
          <input
            id="collection-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            placeholder={t.namePlaceholder}
            className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
          />

          <label htmlFor="collection-description" className="mt-4 block text-sm font-medium text-stone-700 dark:text-stone-200">
            {t.descriptionLabel}
          </label>
          <input
            id="collection-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={280}
            placeholder={t.descriptionPlaceholder}
            className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-400 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
          />

          <label className="mt-4 flex items-center gap-2 text-sm text-stone-700 dark:text-stone-200">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-orange-600"
            />
            {t.publicLabel}
          </label>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => void submitNew()}
              disabled={isSaving || !name.trim()}
              className="rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60"
            >
              {isSaving ? t.creating : t.create}
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-200"
            >
              {t.cancel}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="mt-10 text-sm text-stone-500 dark:text-stone-400">{t.loading}</p>
      ) : collections.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center dark:border-stone-700 dark:bg-stone-900">
          <FolderPlus size={28} strokeWidth={1.5} className="mx-auto text-stone-400" />
          <h2 className="mt-4 text-lg font-semibold text-stone-900 dark:text-white">
            {t.emptyTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600 dark:text-stone-400">
            {t.emptyBody}
          </p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <li key={collection.id}>
              <button
                type="button"
                onClick={() => void openCollection(collection)}
                className="flex w-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white text-start transition-colors hover:border-orange-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-orange-500/40"
              >
                {collection.cover_image ? (
                  <img
                    src={getCardImageSources(collection.cover_image).src}
                    alt=""
                    className="h-36 w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="flex h-36 w-full items-center justify-center bg-stone-100 text-stone-400 dark:bg-stone-800">
                    <FolderPlus size={26} strokeWidth={1.5} />
                  </span>
                )}

                <span className="p-4">
                  <span className="flex items-center justify-between gap-2">
                    <span className="line-clamp-1 text-base font-semibold text-stone-900 dark:text-white">
                      {collection.name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {collection.is_public ? <Globe2 size={11} /> : <Lock size={11} />}
                      {collection.is_public ? t.publicBadge : t.privateBadge}
                    </span>
                  </span>

                  <span className="mt-1 block text-xs text-stone-500 dark:text-stone-400">
                    {t.recipesCount(collection.recipe_count ?? 0)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default CollectionsPage;
