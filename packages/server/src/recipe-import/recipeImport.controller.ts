import type { Response } from "express";

import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { isRecipeExtractionConfigured } from "./geminiRecipe.js";
import {
  importRecipeFromLink,
  importRecipeFromPastedText,
  importRecipeFromYoutube,
  RecipeImportError,
  type RecipeImportErrorCode,
  type RecipeImportResult,
} from "./recipeImport.service.js";

/**
 * The client shows its own copy for the codes it knows (the no-captions line is
 * fixed text the site owner approved), so these messages are the fallback.
 */
const ERRORS: Record<RecipeImportErrorCode, [number, string]> = {
  INVALID_URL: [400, "Paste a link to the recipe."],
  VIDEO_UNAVAILABLE: [
    422,
    "This video can't be opened. It may be private or removed.",
  ],
  NO_CAPTIONS: [422, "This video has no captions to read."],
  YOUTUBE_UNREACHABLE: [
    502,
    "We couldn't read this video's captions right now. Try again in a moment.",
  ],
  PAGE_UNREADABLE: [
    422,
    "We couldn't read that page. Paste the recipe text instead.",
  ],
  TEXT_TOO_SHORT: [400, "Paste a little more text so we can find the recipe."],
  GEMINI_NOT_CONFIGURED: [503, "Recipe import is not set up on this server."],
  GEMINI_FAILED: [
    502,
    "We couldn't build a recipe from this. Try another page, video or text.",
  ],
  NO_CATEGORIES: [503, "There are no recipe categories to fill in yet."],
};

const respond = (res: Response, result: RecipeImportResult): void => {
  res.status(200).json({
    success: true,
    recipe: result.recipe,
    source: result.source,
    pageTitle: result.pageTitle ?? null,
  });
};

const fail = (res: Response, error: unknown): void => {
  if (error instanceof RecipeImportError) {
    const [status, message] = ERRORS[error.code];

    res.status(status).json({ success: false, code: error.code, message });

    return;
  }

  console.error(
    "Recipe import error:",
    error instanceof Error ? error.message : error,
  );

  res.status(500).json({
    success: false,
    code: "IMPORT_FAILED",
    message: "We couldn't import this recipe. Try again.",
  });
};

const importHandler = (
  run: (body: Record<string, unknown>) => Promise<RecipeImportResult>,
) => async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!isRecipeExtractionConfigured()) {
    res.status(503).json({
      success: false,
      code: "GEMINI_NOT_CONFIGURED",
      message: ERRORS.GEMINI_NOT_CONFIGURED[1],
    });

    return;
  }

  try {
    respond(res, await run((req.body ?? {}) as Record<string, unknown>));
  } catch (error) {
    fail(res, error);
  }
};

/** Kept for the YouTube link input, which is not shown while YouTube refuses captions. */
export const importRecipeFromYoutubeController = importHandler((body) =>
  importRecipeFromYoutube(body.url, body.language),
);

export const importRecipeFromLinkController = importHandler((body) =>
  importRecipeFromLink(body.url, body.language),
);

export const importRecipeFromTextController = importHandler((body) =>
  importRecipeFromPastedText(body.text, body.language),
);
