import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useAuth } from "./../../hooks/useAuth";
import { useLanguage } from "./../../hooks/useLanguage";
import { translations } from "./../../i18n";

import {
  createRecipeReview,
  deleteRecipeReview,
  getRecipeReviews,
  updateRecipeReview,
  type RecipeReview,
} from "./../../api/recipe-details.api";
import RecipeDetailsSkeleton from "./../../components/recipes/RecipeDetailsSkeleton";

// Feature
import { useRecipeDetails } from "./../../features/recipe-details/hooks/useRecipeDetails";
import { useRecipeActions } from "./../../features/recipe-details/hooks/useRecipeActions";
import { useShare } from "./../../features/recipe-details/hooks/useShare";
import {
  parseInstructions,
  formatRecipeDate,
  formatCount,
} from "./../../features/recipe-details/utils";

import { RecipeHero } from "./../../features/recipe-details/components/RecipeHero";
import { RecipeFactsGrid } from "./../../features/recipe-details/components/RecipeFactsGrid";
import { RecipeActions } from "./../../features/recipe-details/components/RecipeActions";
import { SaveToCollectionButton } from "../../features/collections/SaveToCollectionButton";
import { CookMode } from "../../features/recipe-details/components/CookMode";
import { ReportRecipeButton } from "../../features/recipe-details/components/ReportRecipeButton";
import { IngredientsPanel } from "./../../features/recipe-details/components/IngredientsPanel";
import { InstructionsPanel } from "./../../features/recipe-details/components/InstructionsPanel";
import { MediaGallery } from "./../../features/recipe-details/components/MediaGallery";
import { ReviewsSection } from "./../../features/recipe-details/components/ReviewsSection";
import type {
  ReviewsPageRequest,
  ReviewsPageResult,
} from "./../../features/recipe-details/components/ReviewsModal";
import { REVIEWS_PER_PAGE } from "./../../features/recipe-details/constants";
import { RecipeErrorState } from "./../../features/recipe-details/components/RecipeErrorState";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useStructuredData } from "../../hooks/useStructuredData";
import { useMetaDescription } from "../../hooks/useMetaDescription";
import { getSchemaImageUrl } from "../../utils/cardImage";
import RecipeNotFoundPage from "./RecipeNotFoundPage";

function RecipeDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const t = translations[language].recipeDetails;

  useEffect(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);

  const details = useRecipeDetails({
    slug,
    isAuthenticated,
    errorMessage: t.errorDescription,
  });

  useDocumentTitle(
    details.recipe?.title
      ? details.recipe.title
      : "Recipe",
  );

  const requireAuth = useCallback(() => navigate("/login"), [navigate]);

  const actions = useRecipeActions({
    id: details.recipe ? String(details.recipe.id) : undefined,
    isAuthenticated,
    onRequireAuth: requireAuth,
  });

  const share = useShare(details.recipe?.title ?? "KinFeast recipe");

  const structuredData = useMemo(() => {
    const recipe = details.recipe;

    if (!recipe) return null;

    const steps = parseInstructions(recipe.instructions)
      .map((step) => step.trim())
      .filter(Boolean);

    const ratings = details.reviewStats;

    const averageRating = ratings.total
      ? ratings.rating_sum / ratings.total
      : null;

    return {
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: recipe.title,
      description: recipe.description ?? undefined,
      image: recipe.recipe_image
        ? getSchemaImageUrl(recipe.recipe_image)
        : undefined,
      url: `https://kinfeast.vercel.app/recipes/${recipe.slug}`,
      mainEntityOfPage: `https://kinfeast.vercel.app/recipes/${recipe.slug}`,
      inLanguage: language,
      recipeCategory: recipe.category_name ?? undefined,
      author: {
        "@type": "Person",
        name: recipe.author_name ?? "KinFeast chef",
      },
      datePublished: recipe.created_at ?? undefined,
      totalTime: recipe.cooking_time
        ? `PT${Number(recipe.cooking_time)}M`
        : undefined,
      recipeInstructions: steps.map((text) => ({
        "@type": "HowToStep",
        text,
      })),
      aggregateRating:
        averageRating && ratings.total
          ? {
              "@type": "AggregateRating",
              ratingValue: Number(averageRating.toFixed(2)),
              reviewCount: ratings.total,
            }
          : undefined,
    };
  }, [details.recipe, details.reviewStats, language]);

  useStructuredData(structuredData);

  useMetaDescription(
    details.recipe
      ? details.recipe.description?.trim() ||
          `${details.recipe.title} - a ${details.recipe.difficulty.toLowerCase()} recipe${
            details.recipe.cooking_time
              ? ` ready in ${details.recipe.cooking_time} minutes`
              : ""
          } on KinFeast, by ${details.recipe.author_name}.`
      : null,
  );

  const breadcrumbData = useMemo(() => {
    const recipe = details.recipe;

    if (!recipe) return null;

    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: language === "ar" ? "الرئيسية" : "Home",
          item: "https://kinfeast.vercel.app/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: language === "ar" ? "الوصفات" : "Recipes",
          item: "https://kinfeast.vercel.app/recipes",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: recipe.title,
          item: `https://kinfeast.vercel.app/recipes/${recipe.slug}`,
        },
      ],
    };
  }, [details.recipe, language]);

  useStructuredData(breadcrumbData, "kinfeast-breadcrumb-schema");

  const instructionSteps = useMemo(
    () => parseInstructions(details.recipe?.instructions),
    [details.recipe?.instructions],
  );

  const [reviewsVersion, setReviewsVersion] = useState(0);

  const handleReviewSubmit = useCallback(
    async (rating: number, comment: string) => {
      if (!details.recipe) return;
      try {
        await createRecipeReview(details.recipe.id, rating, comment);
        await details.reloadReviews();
        setReviewsVersion((version) => version + 1);
      } catch (err) {
        console.error("Review submission error:", err);
      }
    },
    [details],
  );

  const handleReviewUpdate = useCallback(
    async (review: RecipeReview, rating: number, comment: string) => {
      if (!details.recipe) return;

      try {
        await updateRecipeReview(
          details.recipe.id,
          review.id,
          rating,
          comment,
        );

        await details.reloadReviews();
        setReviewsVersion((version) => version + 1);
      } catch (err) {
        console.error("Review update error:", err);
      }
    },
    [details],
  );

  const handleReviewDelete = useCallback(
    async (review: RecipeReview) => {
      if (!details.recipe) return;

      try {
        await deleteRecipeReview(details.recipe.id, review.id);

        await details.reloadReviews();
        setReviewsVersion((version) => version + 1);
      } catch (err) {
        console.error("Review delete error:", err);
      }
    },
    [details],
  );

  const recipeId = details.recipe?.id;

  /** One page of the pop-up's list, straight from the server. */
  const fetchReviewsPage = useCallback(
    async ({ page, rating }: ReviewsPageRequest): Promise<ReviewsPageResult> => {
      if (recipeId === undefined) {
        return { reviews: [], total: 0, totalPages: 1 };
      }

      const result = await getRecipeReviews(recipeId, {
        page,
        limit: REVIEWS_PER_PAGE,
        rating: rating === "all" ? undefined : rating,
      });

      return {
        reviews: result.reviews,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages,
      };
    },
    [recipeId],
  );

  if (details.isLoading) return <RecipeDetailsSkeleton />;

  if (details.isNotFound) {
    return <RecipeNotFoundPage />;
  }

  if (details.error || !details.recipe) {
    return (
      <RecipeErrorState
        title={t.errorTitle}
        message={t.errorDescription}
        retryLabel={t.retry}
        backLabel={t.backToRecipes}
        onRetry={details.reload}
      />
    );
  }

  const { recipe } = details;
  const canReview = String(user?.id) !== String(recipe.author_id);

  return (
    <div className="overflow-hidden bg-gradient-to-br from-stone-50 via-orange-50/30 to-stone-50 dark:from-stone-950 dark:via-stone-900 dark:to-stone-950">
      {/* Hero */}
      <section className="page-container py-8 sm:py-10 lg:py-14 print:py-0">
        <Link
          to="/recipes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 transition hover:text-orange-600 print:hidden dark:text-stone-400 dark:hover:text-orange-400"
        >
          <ArrowLeft size={17} className="rtl:rotate-180" />
          {t.backToRecipes}
        </Link>

        <div className="mt-7 grid gap-8 print:mt-0 print:gap-4 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <RecipeHero
            image={recipe.recipe_image ?? undefined}
            title={recipe.title}
            categoryName={recipe.category_name}
          />

          <div className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2">
              {recipe.cuisine_name && (
                <span className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400">
                  {recipe.cuisine_name}
                </span>
              )}
              <span className="text-stone-300 dark:text-stone-700">•</span>
              <span className="text-sm text-stone-500 dark:text-stone-400">
                {formatRecipeDate(recipe.created_at, language)}
              </span>
            </div>

            <h1 className="mt-4 max-w-3xl font-serif text-4xl font-semibold leading-tight tracking-tight text-stone-950 dark:text-stone-50 sm:text-5xl lg:text-6xl">
              {recipe.title}
            </h1>

            <p className="mt-4 text-base font-medium text-stone-600 dark:text-stone-300">
              {t.labels.by}{" "}
              <span className="text-stone-900 dark:text-stone-100">
                {recipe.author_name}
              </span>
            </p>

            {recipe.description && (
              <p
                dir="auto"
                className="mt-6 max-w-2xl text-base leading-8 text-stone-600 dark:text-stone-400"
              >
                {recipe.description}
              </p>
            )}

            <RecipeFactsGrid
              recipe={recipe}
              likeCount={details.likeCount}
              viewCount={details.viewCount}
              labels={{
                minutes: t.labels.minutes,
                difficulty: t.labels.difficulty,
                servings: t.labels.servings,
                likes: t.labels.likes,
                views: t.labels.views,
              }}
            />

            <div className="print:hidden">
            <RecipeActions
              isFavorited={details.isFavorited}
              isLiked={details.isLiked}
              isActionLoading={actions.isActionLoading}
              shareCopied={share.copied}
              onFavorite={() =>
                actions.toggleFavorite(details.isFavorited, (v) =>
                  details.patch("isFavorited", v),
                )
              }
              onLike={() =>
                actions.toggleLike(details.isLiked, (v, delta) => {
                  details.patch("isLiked", v);
                  details.patch(
                    "likeCount",
                    Math.max(0, details.likeCount + delta),
                  );
                })
              }
              onShare={() => void share.share()}
              onPrint={() => window.print()}
              extraActions={
                details.recipe ? (
                  <>
                    <CookMode
                      title={details.recipe.title}
                      steps={parseInstructions(details.recipe.instructions)
                        .map((step) => step.trim())
                        .filter(Boolean)}
                      labels={t.cookMode}
                    />
                    {isAuthenticated && (
                      <SaveToCollectionButton recipeId={String(details.recipe.id)} />
                    )}
                    <ReportRecipeButton
                      recipeId={String(details.recipe.id)}
                      isAuthenticated={isAuthenticated}
                      onRequireAuth={requireAuth}
                    />
                  </>
                ) : null
              }
              labels={{
                save: t.actions.save,
                saved: t.actions.saved,
                like: t.actions.like,
                liked: t.actions.liked,
                share: t.actions.share,
                copied: t.actions.copied,
                print: t.actions.print,
              }}
            />
            </div>
          </div>
        </div>
      </section>

      {/* Print-only source line: the URL is useless once the sheet is on paper. */}
      <p className="hidden print:mb-4 print:block print:text-xs print:text-stone-600">
        {recipe.title} — KinFeast · https://kinfeast.vercel.app/recipes/{recipe.slug ?? slug}
      </p>

      {/* Ingredients + Instructions */}
      <section className="page-container py-8 sm:py-10">
        <div className="grid gap-8 print:gap-5 lg:grid-cols-[0.72fr_1.28fr] print:grid-cols-1">
          <IngredientsPanel
            ingredients={details.ingredients}
            title={t.labels.ingredients}
            countLabel={formatCount(
              details.ingredients.length,
              t.ingredientCount,
              language,
            )}
            emptyMessage={t.emptyIngredients}
          />
          <InstructionsPanel
            steps={instructionSteps}
            title={t.labels.instructions}
            countLabel={formatCount(
              instructionSteps.length,
              t.stepCount,
              language,
            )}
          />
        </div>
      </section>

      <div className="print:hidden">
      <MediaGallery
        media={details.media}
        title={recipe.title}
        heading={t.labels.media}
        videoLabel={t.media.video}
      />
      </div>

      <div className="print:hidden">
      <ReviewsSection
        reviews={details.reviews}
        reviewStats={details.reviewStats}
        fetchReviewsPage={fetchReviewsPage}
        reviewsVersion={reviewsVersion}
        language={language}
        isAuthenticated={isAuthenticated}
        canReview={canReview}
        onReviewSubmit={handleReviewSubmit}
        currentUserId={user?.id}
        onReviewUpdate={handleReviewUpdate}
        onReviewDelete={handleReviewDelete}
        t={t}
      />
      </div>
    </div>
  );
}

export default RecipeDetailsPage;
