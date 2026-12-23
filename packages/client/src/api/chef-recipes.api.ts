import apiClient from "./client";

export type RecipeDifficulty = "Easy" | "Medium" | "Hard";

export interface ChefRecipeSummary {
  id: string;
  title: string;
  slug: string;
  status: string;
  recipe_image: string | null;
  cooking_time: number | null;
  difficulty: RecipeDifficulty;
  created_at: string;
  category_name: string;
  like_count: number;
  review_count: number;
  view_count: number;
}

export interface ChefRecipeIngredient {
  ingredient_id: string;
  name: string;
  quantity: string | null;
}

export interface ChefRecipeMedia {
  id: string;
  media_type: "image" | "video";
  media_url: string;
  created_at: string;
}

export interface ChefRecipeDetails {
  id: string;
  author_id: string;
  cuisine_id: string | null;
  category_id: string;
  title: string;
  slug: string;
  description: string | null;
  instructions: string;
  cooking_time: number | null;
  servings: number | null;
  difficulty: RecipeDifficulty;
  recipe_image: string | null;
  created_at: string;
  status: string;
  ingredients: ChefRecipeIngredient[];
  media: ChefRecipeMedia[];
}

export interface RecipeFormInput {
  title: string;
  description?: string | null;
  category_id: number;
  cuisine_id?: number | null;
  cooking_time: number;
  servings?: number | null;
  difficulty: RecipeDifficulty;
  instructions: string;
  recipe_image?: string | null;
}

export interface IngredientInput {
  name: string;
  quantity?: string | null;
}

export interface MediaInput {
  media_type: "image" | "video";
  media_url: string;
}

interface RecipesResponse {
  success: boolean;
  recipes: ChefRecipeSummary[];
  message?: string;
}

interface RecipeResponse {
  success: boolean;
  recipe: ChefRecipeDetails;
  message?: string;
}

interface MutationResponse {
  success: boolean;
  message?: string;
  recipe?: { id: string };
  ingredient?: ChefRecipeIngredient;
  media?: ChefRecipeMedia;
}

export async function getMyRecipes(): Promise<ChefRecipeSummary[]> {
  const response = await apiClient.get<RecipesResponse>("/recipes/mine");

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to load your recipes.",
    );
  }

  return response.data.recipes;
}

export async function getMyRecipe(id: string): Promise<ChefRecipeDetails> {
  const response = await apiClient.get<RecipeResponse>(`/recipes/mine/${id}`);

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to load this recipe.",
    );
  }

  return response.data.recipe;
}

export async function createRecipe(
  input: RecipeFormInput,
): Promise<{ id: string }> {
  const response = await apiClient.post<MutationResponse>("/recipes", input);

  if (!response.data.success || !response.data.recipe) {
    throw new Error(
      response.data.message ?? "Unable to create the recipe.",
    );
  }

  return response.data.recipe;
}

export async function updateRecipe(
  id: string,
  input: Partial<RecipeFormInput>,
): Promise<void> {
  const response = await apiClient.patch<MutationResponse>(
    `/recipes/${id}`,
    input,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to save the recipe.",
    );
  }
}

export async function deleteRecipe(id: string): Promise<void> {
  const response = await apiClient.delete<MutationResponse>(`/recipes/${id}`);

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to delete the recipe.",
    );
  }
}

export async function addRecipeIngredient(
  recipeId: string,
  input: IngredientInput,
): Promise<void> {
  const response = await apiClient.post<MutationResponse>(
    `/recipes/${recipeId}/ingredients`,
    {
      name: input.name,
      quantity: input.quantity?.trim() ? input.quantity.trim() : null,
    },
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to add this ingredient.",
    );
  }
}

export async function deleteRecipeIngredient(
  recipeId: string,
  ingredientId: string,
): Promise<void> {
  const response = await apiClient.delete<MutationResponse>(
    `/recipes/${recipeId}/ingredients/${ingredientId}`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to remove this ingredient.",
    );
  }
}

export async function addRecipeMedia(
  recipeId: string,
  input: MediaInput,
): Promise<void> {
  const response = await apiClient.post<MutationResponse>(
    `/recipes/${recipeId}/media`,
    input,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to add this photo.",
    );
  }
}

export async function deleteRecipeMedia(
  recipeId: string,
  mediaId: string,
): Promise<void> {
  const response = await apiClient.delete<MutationResponse>(
    `/recipes/${recipeId}/media/${mediaId}`,
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to remove this photo.",
    );
  }
}

export async function updateRecipeIngredient(
  recipeId: string,
  ingredientId: string,
  quantity: string | null,
): Promise<void> {
  const response = await apiClient.patch<MutationResponse>(
    `/recipes/${recipeId}/ingredients/${ingredientId}`,
    { quantity },
  );

  if (!response.data.success) {
    throw new Error(
      response.data.message ?? "Unable to update this ingredient.",
    );
  }
}
