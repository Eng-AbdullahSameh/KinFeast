import type { Response } from "express";

import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { isRecipeExtractionConfigured } from "./geminiRecipe.js";
import {
  importRecipeFromYoutube,
  RecipeImportError,
  type RecipeImportErrorCode,
} from "./recipeImport.service.js";

/**
 * The client shows its own copy for the codes it knows (the no-captions line is
 * fixed text the site owner approved), so these messages are the fallback.
 */
const ERRORS: Record<RecipeImportErrorCode, [number, string]> = {
  INVALID_URL: [400, "Paste a link to a YouTube video."],
  VIDEO_UNAVAILABLE: [
    422,
    "This video can't be opened. It may be private or removed.",
  ],
  NO_CAPTIONS: [422, "This video has no captions to read."],
  YOUTUBE_UNREACHABLE: [
    502,
    "We couldn't read this video's captions right now. Try again in a moment.",
  ],
  GEMINI_NOT_CONFIGURED: [503, "Recipe import is not set up on this server."],
  GEMINI_FAILED: [
    502,
    "We couldn't build a recipe from this video. Try another video.",
  ],
  NO_CATEGORIES: [503, "There are no recipe categories to fill in yet."],
};

export const importRecipeFromYoutubeController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    if (!isRecipeExtractionConfigured()) {
      res.status(503).json({
        success: false,
        code: "GEMINI_NOT_CONFIGURED",
        message: ERRORS.GEMINI_NOT_CONFIGURED[1],
      });

      return;
    }

    const result = await importRecipeFromYoutube(req.body?.url, req.body?.language);

    res.status(200).json({
      success: true,
      recipe: result.recipe,
      video: result.video,
    });
  } catch (error) {
    if (error instanceof RecipeImportError) {
      const [status, message] = ERRORS[error.code];

      res.status(status).json({
        success: false,
        code: error.code,
        message,
      });

      return;
    }

    console.error(
      "Recipe import error:",
      error instanceof Error ? error.message : error,
    );

    res.status(500).json({
      success: false,
      code: "IMPORT_FAILED",
      message: "We couldn't import this video. Try again.",
    });
  }
};
