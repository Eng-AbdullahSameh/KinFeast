import type { Request, Response } from "express";
import {
  updateRecipe,
  getPublishedRecipes,
  getPublishedRecipeBySlug,
  approveRecipe,
  rejectRecipe,
  getPendingRecipes,
  createRecipe,
  getTrendingRecipes,
  searchRecipesByIngredients,
  getRecipesByAuthor,
  getOwnRecipeById,
  deleteRecipe,
} from "./recipe.service.js";
import { getRecipeCategoryById } from "../recipe-categories/recipeCategory.service.js";
import type { CreateRecipeInput, UpdateRecipeInput } from "./recipe.types.js";
import { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { validateRecipeKeywords } from "./../recipe-keyword/recipeKeyword.utils.js";
import { createNotification } from "../notifications/notification.service.js";
import { cached } from "../config/cache.js";

/**
 * How long the trending list may be served from cache. It is a ranking over
 * the last 30 days, so a few minutes of staleness changes nothing a visitor
 * can notice, and it is the request the page's first photo waits on.
 */
const TRENDING_CACHE_SECONDS = 300;

export const createRecipeController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });

      return;
    }

    const input = req.body as CreateRecipeInput;

    if (!input.title || !input.title.trim()) {
      res.status(400).json({
        success: false,
        message: "Recipe title is required.",
      });

      return;
    }

    if (!input.instructions || !input.instructions.trim()) {
      res.status(400).json({
        success: false,
        message: "Recipe instructions are required.",
      });

      return;
    }

    if (!Number.isInteger(input.category_id) || input.category_id <= 0) {
      res.status(400).json({
        success: false,
        message: "Recipe category is required.",
      });

      return;
    }

    const category = await getRecipeCategoryById(input.category_id);

    if (!category) {
      res.status(400).json({
        success: false,
        message: "Recipe category not found.",
      });

      return;
    }

    if (!Number.isInteger(input.cooking_time) || input.cooking_time <= 0) {
      res.status(400).json({
        success: false,
        message: "Cooking time must be a positive integer.",
      });

      return;
    }

    if (
      input.servings !== undefined &&
      input.servings !== null &&
      (!Number.isInteger(input.servings) ||
        input.servings <= 0 ||
        input.servings > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "Servings must be a whole number between 1 and 100.",
      });

      return;
    }

    if (
      input.difficulty !== undefined &&
      !["Easy", "Medium", "Hard"].includes(input.difficulty)
    ) {
      res.status(400).json({
        success: false,
        message: "Difficulty must be Easy, Medium, or Hard.",
      });

      return;
    }

    let keywords;

    try {
      keywords = validateRecipeKeywords(input.keywords);
    } catch (error) {
      res.status(400).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Invalid recipe keywords.",
      });

      return;
    }

    const recipe = await createRecipe(req.user.userId, {
      ...input,
      keywords,
    });

    res.status(201).json({
      success: true,
      message: "Recipe created successfully.",
      recipe,
    });
  } catch (error) {
    console.error("Create recipe error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create recipe.",
    });
  }
};

export const updateRecipeController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const recipeId =
      typeof req.params.id === "string" ? req.params.id : undefined;
    const input = req.body as UpdateRecipeInput;

    if (!recipeId) {
      res.status(400).json({
        success: false,
        message: "Recipe ID is required.",
      });

      return;
    }

    if (input.title !== undefined && !input.title.trim()) {
      res.status(400).json({
        success: false,
        message: "Recipe title cannot be empty.",
      });

      return;
    }

    if (input.instructions !== undefined && !input.instructions.trim()) {
      res.status(400).json({
        success: false,
        message: "Recipe instructions cannot be empty.",
      });

      return;
    }

    if (
      input.category_id !== undefined &&
      (!Number.isInteger(input.category_id) || input.category_id <= 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Recipe category must be a positive integer.",
      });

      return;
    }

    if (input.category_id !== undefined) {
      const category = await getRecipeCategoryById(input.category_id);

      if (!category) {
        res.status(400).json({
          success: false,
          message: "Recipe category not found.",
        });

        return;
      }
    }

    if (
      input.difficulty !== undefined &&
      !["Easy", "Medium", "Hard"].includes(input.difficulty)
    ) {
      res.status(400).json({
        success: false,
        message: "Difficulty must be Easy, Medium, or Hard.",
      });

      return;
    }

    if (
      input.servings !== undefined &&
      input.servings !== null &&
      (!Number.isInteger(input.servings) ||
        input.servings <= 0 ||
        input.servings > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "Servings must be a whole number between 1 and 100.",
      });

      return;
    }

    if (
      input.cooking_time !== undefined &&
      (!Number.isInteger(input.cooking_time) || input.cooking_time <= 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Cooking time must be a positive integer.",
      });

      return;
    }

    
    if (input.keywords !== undefined) {
      try {
        input.keywords = validateRecipeKeywords(input.keywords);
      } catch (error) {
        res.status(400).json({
          success: false,
          message:
            error instanceof Error
              ? error.message
              : "Invalid recipe keywords.",
        });

        return;
      }
    }

    const recipe = await updateRecipe(recipeId, {
      ...input,
      title: input.title?.trim(),
      description:
        input.description === undefined
          ? undefined
          : input.description?.trim() || null,
      instructions:
        input.instructions === undefined
          ? undefined
          : input.instructions.trim(),
    });

    res.status(200).json({
      success: true,
      message: "Recipe updated successfully.",
      recipe,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "RECIPE_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Recipe not found.",
      });

      return;
    }

    console.error("Recipe update error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update recipe.",
    });
  }
};

export const getRecipes = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const rawPage = Number(req.query.page ?? 1);
    const rawLimit = Number(req.query.limit ?? 12);

    const page =
      Number.isInteger(rawPage) && rawPage > 0
        ? rawPage
        : 1;

    const limit =
      Number.isInteger(rawLimit) && rawLimit > 0
        ? Math.min(rawLimit, 48)
        : 12;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    const categoryId =
      typeof req.query.category_id === "string" &&
      req.query.category_id.trim() !== ""
        ? Number(req.query.category_id)
        : undefined;

    const cuisineId =
      typeof req.query.cuisine_id === "string" &&
      req.query.cuisine_id.trim() !== ""
        ? Number(req.query.cuisine_id)
        : undefined;

    const difficulty =
      typeof req.query.difficulty === "string" &&
      ["Easy", "Medium", "Hard"].includes(req.query.difficulty)
        ? (req.query.difficulty as "Easy" | "Medium" | "Hard")
        : undefined;

    if (
      categoryId !== undefined &&
      (!Number.isInteger(categoryId) || categoryId <= 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid category filter.",
      });

      return;
    }

    if (
      cuisineId !== undefined &&
      (!Number.isInteger(cuisineId) || cuisineId <= 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid cuisine filter.",
      });

      return;
    }

    const result = await getPublishedRecipes({
      page,
      limit,
      search,
      categoryId,
      cuisineId,
      difficulty,
    });

    res.status(200).json({
      success: true,
      recipes: result.recipes,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get recipes error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch recipes.",
    });
  }
};

export const getTrendingRecipesController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const rawLimit = Number(req.query.limit ?? 12);

    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.floor(rawLimit), 1), 24)
      : 12;

    const recipes = await cached(
      `kinfeast:trending:${limit}`,
      TRENDING_CACHE_SECONDS,
      () => getTrendingRecipes({ limit }),
    );

    // The list is identical for every visitor and it is what the page's first
    // photo waits on, so the CDN may serve it for the same few minutes the
    // function caches it. Vary: Origin is already set by CORS, so each origin
    // keeps its own copy.
    res.setHeader(
      "Cache-Control",
      `public, s-maxage=${TRENDING_CACHE_SECONDS}, stale-while-revalidate=${TRENDING_CACHE_SECONDS * 2}`,
    );

    res.status(200).json({
      success: true,
      recipes,
    });
  } catch (error) {
    console.error("Get trending recipes error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch trending recipes.",
    });
  }
};

export const getRecipeBySlug = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const slug =
      typeof req.params.slug === "string"
        ? req.params.slug
        : undefined;

    if (!slug) {
      res.status(400).json({
        success: false,
        message: "Recipe slug is required.",
      });

      return;
    }

    const recipe = await getPublishedRecipeBySlug(slug);

    res.status(200).json({
      success: true,
      recipe,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "RECIPE_NOT_FOUND"
    ) {
      res.status(404).json({
        success: false,
        message: "Recipe not found.",
      });

      return;
    }

    console.error("Get recipe error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch recipe.",
    });
  }
};

export const approveRecipeController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipe = await approveRecipe(req.params.id as string);

    await createNotification({
      userId: recipe.author_id,
      type: "recipe_approved",
      recipeId: recipe.id,
      metadata: { recipeTitle: recipe.title, recipeSlug: recipe.slug ?? null },
    });

    res.status(200).json({
      success: true,
      message: "Recipe approved successfully.",
      recipe,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "RECIPE_NOT_PENDING") {
      res.status(409).json({
        success: false,
        message: "Recipe does not exist or is not pending.",
      });

      return;
    }

    console.error("Approve recipe error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to approve recipe.",
    });
  }
};

export const rejectRecipeController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipe = await rejectRecipe(req.params.id as string);

    await createNotification({
      userId: recipe.author_id,
      type: "recipe_rejected",
      recipeId: recipe.id,
      metadata: { recipeTitle: recipe.title, recipeSlug: recipe.slug ?? null },
    });

    res.status(200).json({
      success: true,
      message: "Recipe rejected successfully.",
      recipe,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "RECIPE_NOT_PENDING") {
      res.status(409).json({
        success: false,
        message: "Recipe does not exist or is not pending.",
      });

      return;
    }

    console.error("Reject recipe error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to reject recipe.",
    });
  }
};

export const getPendingRecipesController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipes = await getPendingRecipes();

    res.status(200).json({
      success: true,
      recipes,
    });
  } catch (error) {
    console.error("Get pending recipes error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch pending recipes.",
    });
  }
};


export const searchRecipesByIngredientsController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const rawIngredients = req.query.ingredients;

    const ingredientNames = (
      Array.isArray(rawIngredients)
        ? rawIngredients
        : [rawIngredients]
    )
      .filter(
        (value): value is string => typeof value === "string",
      )
      .flatMap((value) => value.split(","))
      .map((name) => name.trim())
      .filter(Boolean);

    const uniqueIngredients = [
      ...new Set(
        ingredientNames.map((name) => name.toLocaleLowerCase()),
      ),
    ];

    if (uniqueIngredients.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please provide at least one ingredient.",
      });

      return;
    }

    if (uniqueIngredients.length > 30) {
      res.status(400).json({
        success: false,
        message: "You can search with up to 30 ingredients.",
      });

      return;
    }

    const result = await searchRecipesByIngredients(
      uniqueIngredients,
    );

    const message =
      result.mode === "matches"
        ? "Recipes matching your ingredients were found."
        : result.mode === "fallback"
          ? "No recipes matched the usual criteria. Here are recipes that use at least one of your ingredients."
          : "No recipes containing your selected ingredients were found. Try different ingredients.";

    res.status(200).json({
      success: true,
      message,
      mode: result.mode,
      recipes: result.recipes,
    });
  } catch (error) {
    console.error("Ingredient recipe search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to search recipes by ingredients.",
    });
  }
};
export const getMyRecipesController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });

      return;
    }

    const recipes = await getRecipesByAuthor(req.user.userId);

    res.status(200).json({
      success: true,
      recipes,
    });
  } catch (error) {
    console.error("Get my recipes error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch your recipes.",
    });
  }
};

export const getMyRecipeController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });

      return;
    }

    const recipe = await getOwnRecipeById(
      req.user.userId,
      req.params.id as string,
    );

    res.status(200).json({
      success: true,
      recipe,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "RECIPE_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Recipe not found.",
      });

      return;
    }

    console.error("Get my recipe error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch this recipe.",
    });
  }
};

export const deleteRecipeController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });

      return;
    }

    const recipe = await deleteRecipe(
      req.user.userId,
      req.params.id as string,
    );

    res.status(200).json({
      success: true,
      message: "Recipe deleted.",
      recipe,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "RECIPE_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Recipe not found.",
      });

      return;
    }

    console.error("Delete recipe error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete this recipe.",
    });
  }
};
