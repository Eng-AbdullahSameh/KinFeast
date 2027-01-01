import { ArrowLeft, Globe2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getPublicCollection,
  type CollectionRecipe,
  type PublicCollection,
} from "../../api/collections.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useMetaDescription } from "../../hooks/useMetaDescription";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { getCardImageSources } from "../../utils/cardImage";

function PublicCollectionPage() {
  const { id } = useParams<{ id: string }>();
  const { language } = useLanguage();
  const t = translations[language].collections;

  const [collection, setCollection] = useState<PublicCollection | null>(null);
  const [recipes, setRecipes] = useState<CollectionRecipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMissing, setIsMissing] = useState(false);

  useDocumentTitle(collection?.name ?? t.docTitle);

  useMetaDescription(
    collection
      ? collection.description?.trim() ||
          `${collection.name} - a recipe collection shared by ${collection.owner_name} on KinFeast.`
      : null,
  );

  useEffect(() => {
    window.scrollTo({ top: 0 });

    if (!id) return;

    let cancelled = false;

    getPublicCollection(id)
      .then((result) => {
        if (cancelled) return;
        setCollection(result.collection);
        setRecipes(result.recipes);
      })
      .catch(() => {
        if (!cancelled) setIsMissing(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="page-container py-16">
        <p className="text-sm text-stone-500 dark:text-stone-400">{t.loading}</p>
      </div>
    );
  }

  if (isMissing || !collection) {
    return (
      <div className="page-container py-16 text-center">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          {t.notFound}
        </h1>
        <Link
          to="/recipes"
          className="mt-6 inline-block rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-stone-900"
        >
          {t.browseRecipes}
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container py-12 sm:py-16">
      <Link
        to="/recipes"
        className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 transition-colors hover:text-orange-700 dark:text-stone-400 dark:hover:text-orange-400"
      >
        <ArrowLeft size={16} strokeWidth={2} className="rtl:rotate-180" />
        {t.browseRecipes}
      </Link>

      <header className="mt-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-400">
          <Globe2 size={14} strokeWidth={2} />
          {t.publicBadge}
        </span>

        <h1 className="mt-4 text-3xl font-bold text-stone-900 dark:text-white sm:text-4xl">
          {collection.name}
        </h1>

        {collection.description && (
          <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
            {collection.description}
          </p>
        )}

        <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">
          {t.sharedBy(collection.owner_name)}
          {collection.owner_username && (
            <>
              {" · "}
              <Link
                to={`/chefs/${collection.owner_username}`}
                className="font-semibold text-orange-700 hover:underline dark:text-orange-400"
              >
                {t.ownerProfile}
              </Link>
            </>
          )}
        </p>
      </header>

      {recipes.length === 0 ? (
        <p className="mt-10 text-sm text-stone-600 dark:text-stone-400">
          {t.emptyCollection}
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <Link
                to={`/recipes/${recipe.slug}`}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-colors hover:border-orange-300 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-orange-500/40"
              >
                {recipe.recipe_image ? (
                  <img
                    src={getCardImageSources(recipe.recipe_image).src}
                    alt=""
                    className="h-40 w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="block h-40 w-full bg-stone-100 dark:bg-stone-800" />
                )}

                <span className="p-4 text-base font-semibold text-stone-900 dark:text-white">
                  {recipe.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default PublicCollectionPage;
