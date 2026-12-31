import { ChefHat, Search, Utensils, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import apiClient from "../../api/client";
import { getChefs, type Chef } from "../../api/chefs.api";
import { getRecipes, type Recipe } from "../../api/recipes.api";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { formatCount } from "../../utils/formatCount";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

interface Ingredient {
  id: number | string;
  name: string;
}

interface Suggestions {
  recipes: Recipe[];
  chefs: Chef[];
  ingredients: Ingredient[];
}

const EMPTY: Suggestions = { recipes: [], chefs: [], ingredients: [] };

export default function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const { language } = useLanguage();
  const t = translations[language].search;
  const navigate = useNavigate();

  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Suggestions>(EMPTY);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    setTerm("");
    setResults(EMPTY);

    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);

    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  // Live suggestions: one debounce, three parallel lookups.
  useEffect(() => {
    if (!open) return;

    const query = term.trim();

    if (query.length < 2) {
      setResults(EMPTY);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    const timer = window.setTimeout(() => {
      Promise.allSettled([
        getRecipes({ search: query, limit: 4 }),
        getChefs({ search: query, limit: 3 }),
        apiClient.get<{ ingredients: Ingredient[] }>("/ingredients", {
          params: { search: query },
        }),
      ]).then(([recipeResult, chefResult, ingredientResult]) => {
        if (cancelled) return;

        setResults({
          recipes:
            recipeResult.status === "fulfilled" ? recipeResult.value.recipes : [],
          chefs: chefResult.status === "fulfilled" ? chefResult.value.chefs : [],
          ingredients:
            ingredientResult.status === "fulfilled"
              ? (ingredientResult.value.data.ingredients ?? []).slice(0, 6)
              : [],
        });
        setIsLoading(false);
      });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [term, open]);

  const hasResults = useMemo(
    () =>
      results.recipes.length > 0 ||
      results.chefs.length > 0 ||
      results.ingredients.length > 0,
    [results],
  );

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = term.trim();

    onClose();
    go(query ? `/recipes?search=${encodeURIComponent(query)}` : "/recipes");
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-stone-950/50 px-4 pt-24 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default"
      />

      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-2xl rounded-3xl border border-stone-200 bg-white p-4 shadow-2xl dark:border-stone-800 dark:bg-stone-900 sm:p-6"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-orange-700 dark:text-orange-400">
            {t.title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-full p-2 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              size={18}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-stone-400 ltr:left-4 rtl:right-4"
            />

            <input
              ref={inputRef}
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder={t.placeholder}
              aria-label={t.title}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-3.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-orange-500 ltr:pl-11 ltr:pr-4 rtl:pl-4 rtl:pr-11"
            />
          </div>

          <button
            type="submit"
            className="rounded-2xl bg-orange-700 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-orange-800"
          >
            {t.submit}
          </button>
        </div>

        {term.trim().length >= 2 && (
          <div className="mt-4 max-h-[55vh] overflow-y-auto rounded-2xl border border-stone-200 dark:border-stone-800">
            {isLoading && !hasResults && (
              <p className="px-4 py-6 text-center text-sm text-stone-500 dark:text-stone-400">
                {t.searching}
              </p>
            )}

            {!isLoading && !hasResults && (
              <p className="px-4 py-6 text-center text-sm text-stone-500 dark:text-stone-400">
                {t.noResults}
              </p>
            )}

            {results.recipes.length > 0 && (
              <section className="border-b border-stone-100 p-3 last:border-b-0 dark:border-stone-800">
                <h3 className="px-2 pb-2 text-[11px] font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
                  {t.recipes}
                </h3>

                <ul>
                  {results.recipes.map((recipe) => (
                    <li key={recipe.id}>
                      <button
                        type="button"
                        onClick={() => go(`/recipes/${recipe.slug}`)}
                        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition-colors hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-700 dark:text-orange-400">
                          <Utensils size={15} />
                        </span>

                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-stone-900 dark:text-white">
                            {recipe.title}
                          </span>
                          <span className="block truncate text-xs text-stone-500 dark:text-stone-400">
                            {recipe.author_name}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.chefs.length > 0 && (
              <section className="border-b border-stone-100 p-3 last:border-b-0 dark:border-stone-800">
                <h3 className="px-2 pb-2 text-[11px] font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
                  {t.chefs}
                </h3>

                <ul>
                  {results.chefs.map((chef) => (
                    <li key={chef.id}>
                      <button
                        type="button"
                        onClick={() => go(`/chefs/${chef.username}`)}
                        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition-colors hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-500/10 text-orange-700 dark:text-orange-400">
                          {chef.profile_image ? (
                            <img
                              src={chef.profile_image}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ChefHat size={15} />
                          )}
                        </span>

                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-stone-900 dark:text-white">
                            {chef.name}
                          </span>
                          <span className="block truncate text-xs text-stone-500 dark:text-stone-400">
                            {formatCount(chef.recipe_count)}{" "}
                            {chef.recipe_count === 1
                              ? t.recipesCountOne
                              : t.recipesCount}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.ingredients.length > 0 && (
              <section className="p-3">
                <h3 className="px-2 pb-2 text-[11px] font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
                  {t.ingredients}
                </h3>

                <div className="flex flex-wrap gap-2 px-2">
                  {results.ingredients.map((ingredient) => (
                    <button
                      key={ingredient.id}
                      type="button"
                      onClick={() =>
                        go(`/recipes?search=${encodeURIComponent(ingredient.name)}`)
                      }
                      className="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                    >
                      {ingredient.name}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
          {t.hint}
        </p>
      </form>
    </div>
  );
}
