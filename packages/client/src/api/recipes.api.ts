import apiClient from "./client";

export interface Recipe {
  id: number | string;
  author_id: number | string;
  author_name: string;
  slug: string;
  cuisine_id: number | string | null;
  category_id: number | string;
  cuisine_name: string | null;
  category_name: string;
  title: string;
  description: string | null;
  instructions: string;
  cooking_time: number | null;
  servings?: number | null;
  difficulty: "Easy" | "Medium" | "Hard";
  recipe_image: string | null;
  created_at: string;
  status: string;
  /** Sent by the list, trending and favorites endpoints so cards can show it. */
  view_count?: number;
  like_count?: number;
}

export interface TrendingRecipe extends Recipe {
  view_count: number;
  like_count: number;
  favorite_count: number;
  review_count: number;
  average_rating: number;
  trending_score: number;
}

export interface RecipeCategory {
  id: number | string;
  name: string;
  slug: string;
  created_at: string;
  recipe_count?: number;
  image_url?: string | null;
}

export interface Cuisine {
  id: number | string;
  name: string;
  created_at: string;
}

export interface RecipesPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface RecipesResponse {
  success: boolean;
  recipes: Recipe[];
  pagination: RecipesPagination;
  message?: string;
}

interface TrendingRecipesResponse {
  success: boolean;
  recipes: TrendingRecipe[];
  message?: string;
}

interface RecipeCategoriesResponse {
  success: boolean;
  categories: RecipeCategory[];
  message?: string;
}

interface CuisinesResponse {
  success: boolean;
  cuisines: Cuisine[];
  message?: string;
}

export interface GetRecipesParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  cuisineId?: string;
  difficulty?: "Easy" | "Medium" | "Hard";
}

export interface PaginatedRecipes {
  recipes: Recipe[];
  pagination: RecipesPagination;
}

export async function getRecipes(
  params: GetRecipesParams = {},
): Promise<PaginatedRecipes> {
  const response = await apiClient.get<RecipesResponse>("/recipes", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 12,
      search: params.search || undefined,
      category_id: params.categoryId || undefined,
      cuisine_id: params.cuisineId || undefined,
      difficulty: params.difficulty || undefined,
    },
  });

  if (!response.data.success) {
    throw new Error(response.data.message ?? "Unable to fetch recipes.");
  }

  return {
    recipes: response.data.recipes,
    pagination: response.data.pagination,
  };
}

export async function getTrendingRecipes(
  limit = 12,
): Promise<TrendingRecipe[]> {
  const key = `trending:${limit}`;

  // index.html starts this request while the bundle is still downloading, so
  // the answer is often already here. It is used once and then dropped.
  const prefetched = (
    window as unknown as {
      __kinfeastPrefetched?: Record<
        string,
        Promise<TrendingRecipesResponse | null> | undefined
      >;
    }
  ).__kinfeastPrefetched;

  let data: TrendingRecipesResponse | null = null;

  const pending = prefetched?.[key];

  if (pending && prefetched) {
    delete prefetched[key];

    data = await pending.catch(() => null);
  }

  if (!data || !data.success) {
    const response = await apiClient.get<TrendingRecipesResponse>(
      "/recipes/trending",
      {
        params: {
          limit,
        },
      },
    );

    data = response.data;
  }

  if (!data.success) {
    throw new Error(
      data.message ?? "Unable to fetch trending recipes.",
    );
  }

  return data.recipes;
}

export async function getRecipeCategories(): Promise<RecipeCategory[]> {
  const response = await apiClient.get<RecipeCategoriesResponse>(
    "/recipe-categories",
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to fetch recipe categories.",
    );
  }

  return response.data.categories;
}

export async function getCuisines(): Promise<Cuisine[]> {
  const response = await apiClient.get<CuisinesResponse>("/cuisines");

  if (!response.data.success) {
    throw new Error(response.data.message ?? "Unable to fetch cuisines.");
  }

  return response.data.cuisines;
}


export interface IngredientSearchRecipe {
  id: number | string;
  author_id: number | string;
  author_name: string;
  slug: string;
  title: string;
  description: string | null;
  category_id: number | string;
  category_name: string;
  cuisine_id: number | string | null;
  cuisine_name: string | null;
  cooking_time: number | null;
  difficulty: "Easy" | "Medium" | "Hard";
  recipe_image: string | null;
  created_at: string;
  popularity_score: number;
  /** Sent by the ingredient search so the card can show the same numbers. */
  view_count?: number;
  like_count?: number;
  total_ingredient_count: number;
  matched_ingredient_count: number;
  missing_ingredient_count: number;
  ingredients: {
    id: number | string;
    name: string;
    quantity: string | null;
    is_available: boolean;
  }[];
  matched_ingredients: {
    id: number | string;
    name: string;
    quantity: string | null;
  }[];
  missing_ingredients: {
    id: number | string;
    name: string;
    quantity: string | null;
  }[];
}

export interface IngredientSearchResponse {
  success: boolean;
  message: string;
  mode: "matches" | "fallback" | "no_matches";
  recipes: IngredientSearchRecipe[];
}

export async function searchRecipesByIngredients(
  ingredients: string[],
): Promise<IngredientSearchResponse> {
  const response = await apiClient.get<IngredientSearchResponse>(
    "/recipes/search-by-ingredients",
    {
      params: {
        ingredients: ingredients.join(","),
      },
    },
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message || "Unable to search recipes by ingredients.",
    );
  }

  return response.data;
}
