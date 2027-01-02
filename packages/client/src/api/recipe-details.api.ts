import apiClient from "./client";
import type { Recipe } from "./recipes.api";

export interface RecipeIngredient {
  recipe_id: number | string;
  ingredient_id: number | string;
  name: string;
  quantity: string | null;
}

export interface RecipeMedia {
  id: number | string;
  recipe_id: number | string;
  media_type: "image" | "video";
  media_url: string;
  created_at: string;
}

export interface RecipeReview {
  id: number | string;
  user_id: number | string;
  user_name: string;
  recipe_id: number | string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

interface RecipeResponse {
  success: boolean;
  recipe: Recipe;
  message?: string;
}

interface IngredientsResponse {
  success: boolean;
  ingredients: RecipeIngredient[];
  message?: string;
}

interface MediaResponse {
  success: boolean;
  media: RecipeMedia[];
  message?: string;
}

interface LikeCountResponse {
  success: boolean;
  like_count: number;
  message?: string;
}

interface LikeStatusResponse {
  success: boolean;
  liked: boolean;
  message?: string;
}

interface LikeMutationResponse {
  success: boolean;
  message?: string;
}

interface ReviewsResponse {
  success: boolean;
  reviews: RecipeReview[];
  pagination?: ReviewsPagination;
  stats?: RecipeReviewStats;
  message?: string;
}

/** The numbers the recipe page shows above the list, without the list itself. */
export interface RecipeReviewStats {
  total: number;
  rating_sum: number;
  /** How many reviews carry each star, keyed 1-5. */
  counts: Record<string, number>;
}

export interface ReviewsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface RecipeReviewsPage {
  reviews: RecipeReview[];
  pagination: ReviewsPagination;
  stats: RecipeReviewStats;
}

interface ReviewMutationResponse {
  success: boolean;
  review?: RecipeReview;
  message?: string;
}

interface ViewCountResponse {
  success: boolean;
  view_count: number;
  message?: string;
}

interface ViewMutationResponse {
  success: boolean;
  new_view?: boolean;
  message?: string;
}

const RECIPE_REQUEST_CACHE_TTL = 15_000;

const recipeRequestCache = new Map<
  string,
  {
    promise: Promise<Recipe>;
    expiresAt: number;
  }
>();

function requestRecipeBySlug(slug: string): Promise<Recipe> {
  const responsePromise = apiClient
    .get<RecipeResponse>(
      `/recipes/${encodeURIComponent(slug)}`,
    )
    .then((response) => {
      if (!response.data.success) {
        throw new Error(
          response.data.message ?? "Unable to fetch recipe.",
        );
      }

      return response.data.recipe;
    });

  return responsePromise;
}

function getCachedRecipeBySlug(slug: string): Promise<Recipe> {
  const cached = recipeRequestCache.get(slug);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.promise;
  }

  recipeRequestCache.delete(slug);

  const promise = requestRecipeBySlug(slug);

  recipeRequestCache.set(slug, {
    promise,
    expiresAt: Date.now() + RECIPE_REQUEST_CACHE_TTL,
  });

  promise.catch(() => {
    if (recipeRequestCache.get(slug)?.promise === promise) {
      recipeRequestCache.delete(slug);
    }
  });

  return promise;
}

export function prefetchRecipeBySlug(slug: string): void {
  if (!slug.trim()) return;

  void getCachedRecipeBySlug(slug).catch(() => {
    // The normal page hook handles loading errors.
  });
}

export async function getRecipeBySlug(
  slug: string,
): Promise<Recipe> {
  return getCachedRecipeBySlug(slug);
}


export async function getRecipeIngredients(
  recipeId: number | string,
): Promise<RecipeIngredient[]> {
  const response = await apiClient.get<IngredientsResponse>(
    `/recipes/${recipeId}/ingredients`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch ingredients.",
    );
  }

  return response.data.ingredients;
}

export async function getRecipeMedia(
  recipeId: number | string,
): Promise<RecipeMedia[]> {
  const response = await apiClient.get<MediaResponse>(
    `/recipes/${recipeId}/media`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch recipe media.",
    );
  }

  return response.data.media;
}

export async function getRecipeLikeCount(
  recipeId: number | string,
): Promise<number> {
  const response = await apiClient.get<LikeCountResponse>(
    `/recipes/${recipeId}/likes/count`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch like count.",
    );
  }

  return response.data.like_count;
}

export async function getRecipeLikeStatus(
  recipeId: number | string,
): Promise<boolean> {
  const response = await apiClient.get<LikeStatusResponse>(
    `/recipes/${recipeId}/like`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch like status.",
    );
  }

  return response.data.liked;
}

export async function addRecipeLike(
  recipeId: number | string,
): Promise<void> {
  const response = await apiClient.post<LikeMutationResponse>(
    `/recipes/${recipeId}/like`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to like recipe.",
    );
  }
}

export async function removeRecipeLike(
  recipeId: number | string,
): Promise<void> {
  const response = await apiClient.delete<LikeMutationResponse>(
    `/recipes/${recipeId}/like`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to unlike recipe.",
    );
  }
}

/**
 * One page of a recipe's reviews. `rating` keeps only the reviews carrying
 * that star, and `stats` describes the whole recipe whatever page this is,
 * so the page never has to hold every review to show its numbers.
 */
export async function getRecipeReviews(
  recipeId: number | string,
  params: { page?: number; limit?: number; rating?: number } = {},
): Promise<RecipeReviewsPage> {
  const response = await apiClient.get<ReviewsResponse>(
    `/recipes/${recipeId}/reviews`,
    {
      params: {
        page: params.page,
        limit: params.limit,
        rating: params.rating,
      },
    },
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch reviews.",
    );
  }

  // An API that predates the stats still pages, so the page would show the
  // size of the page instead of the number of reviews. Ask it for the whole
  // list once and work the numbers out here, the way the site used to.
  if (!response.data.stats) {
    const full = await apiClient.get<ReviewsResponse>(
      `/recipes/${recipeId}/reviews`,
    );

    const all = full.data.reviews ?? [];
    const start = ((params.page ?? 1) - 1) * (params.limit ?? all.length);
    const size = params.limit ?? all.length;
    const matching = params.rating
      ? all.filter((review) => Math.round(Number(review.rating)) === params.rating)
      : all;

    return {
      reviews: matching.slice(start, start + size),
      pagination: {
        page: params.page ?? 1,
        limit: size,
        total: matching.length,
        totalPages: Math.max(1, Math.ceil(matching.length / Math.max(1, size))),
      },
      stats: {
        total: all.length,
        rating_sum: all.reduce((sum, review) => sum + Number(review.rating), 0),
        counts: {},
      },
    };
  }

  const pagination = response.data.pagination ?? {
    page: params.page ?? 1,
    limit: params.limit ?? response.data.reviews.length,
    total: response.data.reviews.length,
    totalPages: 1,
  };

  const stats = response.data.stats;

  return {
    reviews: response.data.reviews,
    pagination,
    stats,
  };
}

export async function createRecipeReview(
  recipeId: number | string,
  rating: number,
  comment: string,
): Promise<RecipeReview> {
  const response = await apiClient.post<ReviewMutationResponse>(
    `/recipes/${recipeId}/reviews`,
    {
      rating,
      comment: comment.trim() || undefined,
    },
  );

  if (!response.data.success || !response.data.review) {
    throw new Error(
      response.data.message ?? "Unable to create review.",
    );
  }

  return response.data.review;
}

export async function getRecipeViewCount(
  recipeId: number | string,
): Promise<number> {
  const response = await apiClient.get<ViewCountResponse>(
    `/recipes/${recipeId}/views/count`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch view count.",
    );
  }

  return response.data.view_count;
}

const VISITOR_KEY_STORAGE_KEY = "kinfeast_visitor_key";

function getAnonymousVisitorKey(): string {
  try {
    const existingKey = localStorage.getItem(VISITOR_KEY_STORAGE_KEY);

    if (existingKey) return existingKey;

    const newKey = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY_STORAGE_KEY, newKey);
    return newKey;
  } catch {
    // If storage is unavailable, this visit can still be recorded, but
    // deduplication will only last for the current page lifetime.
    return crypto.randomUUID();
  }
}

export async function recordRecipeView(
  recipeId: number | string,
): Promise<void> {
  const response = await apiClient.post<ViewMutationResponse>(
    `/recipes/${recipeId}/views`,
    undefined,
    {
      headers: {
        "X-Visitor-Key": getAnonymousVisitorKey(),
      },
    },
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to record recipe view.",
    );
  }
}
export async function updateRecipeReview(
  recipeId: number | string,
  reviewId: number | string,
  rating: number,
  comment: string,
): Promise<RecipeReview> {
  const response = await apiClient.patch<ReviewMutationResponse>(
    `/recipes/${recipeId}/reviews/${reviewId}`,
    {
      rating,
      comment: comment.trim() || undefined,
    },
  );

  if (!response.data.success || !response.data.review) {
    throw new Error(
      response.data.message ?? "Unable to update this review.",
    );
  }

  return response.data.review;
}

export async function deleteRecipeReview(
  recipeId: number | string,
  reviewId: number | string,
): Promise<void> {
  const response = await apiClient.delete<ReviewMutationResponse>(
    `/recipes/${recipeId}/reviews/${reviewId}`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to delete this review.",
    );
  }
}

export type ReviewReportReason = "spam" | "abuse" | "off-topic" | "other";

export const reportReview = async (
  reviewId: string,
  reason: ReviewReportReason,
  note?: string,
): Promise<{ success: boolean; message: string }> => {
  const { data } = await apiClient.post<{ success: boolean; message: string }>(
    `/reviews/${reviewId}/report`,
    { reason, note },
  );

  return data;
};
