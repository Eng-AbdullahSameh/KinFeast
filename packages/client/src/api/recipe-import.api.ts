import axios from "axios";

import apiClient from "./client";

export interface ImportedIngredient {
  name: string;
  quantity: string | null;
}

export interface ImportedRecipe {
  title: string;
  description: string | null;
  ingredients: ImportedIngredient[];
  steps: string[];
  cookingTimeMinutes: number | null;
  servings: number | null;
  categoryId: number | null;
}

export type RecipeImportSource = "page" | "text" | "youtube";

export interface RecipeImportResult {
  recipe: ImportedRecipe;
  source: RecipeImportSource;
  pageTitle: string | null;
}

interface ImportResponse {
  success: boolean;
  recipe?: ImportedRecipe;
  source?: RecipeImportSource;
  pageTitle?: string | null;
  code?: string;
  message?: string;
}

/**
 * The server sends a code for the failures the form shows its own copy for, so
 * the wording on the page stays in the site's own voice.
 */
export class RecipeImportError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const post = async (
  path: string,
  body: Record<string, unknown>,
): Promise<RecipeImportResult> => {
  try {
    const response = await apiClient.post<ImportResponse>(path, body);

    if (!response.data.success || !response.data.recipe) {
      throw new RecipeImportError(
        response.data.code ?? "IMPORT_FAILED",
        response.data.message ?? "Unable to import this recipe.",
      );
    }

    return {
      recipe: response.data.recipe,
      source: response.data.source ?? "page",
      pageTitle: response.data.pageTitle ?? null,
    };
  } catch (error) {
    if (error instanceof RecipeImportError) throw error;

    if (axios.isAxiosError(error)) {
      const data = error.response?.data as ImportResponse | undefined;

      throw new RecipeImportError(
        data?.code ?? "IMPORT_FAILED",
        data?.message ?? "Unable to import this recipe.",
      );
    }

    throw new RecipeImportError("IMPORT_FAILED", "Unable to import this recipe.");
  }
};

/** Reads a recipe page: its schema.org data first, then the model. */
export const importRecipeFromLink = (
  url: string,
  language: "ar" | "en",
): Promise<RecipeImportResult> =>
  post("/recipe-import/link", { url, language });

/** Turns text the chef pasted into the form fields. */
export const importRecipeFromText = (
  text: string,
  language: "ar" | "en",
): Promise<RecipeImportResult> =>
  post("/recipe-import/text", { text, language });

/**
 * Kept for the YouTube link input, which is not shown while YouTube refuses
 * captions to server addresses.
 */
export const importRecipeFromYoutube = (
  url: string,
  language: "ar" | "en",
): Promise<RecipeImportResult> =>
  post("/recipe-import/youtube", { url, language });
