import type { Response } from "express";

import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { isRecipeExtractionConfigured } from "./geminiRecipe.js";
import {
  importRecipeFromAudioPart,
  importRecipeFromLink,
  importRecipeFromPastedText,
  importRecipeFromYoutube,
  RecipeImportError,
  type RecipeImportErrorCode,
  type RecipeImportResult,
} from "./recipeImport.service.js";
import {
  createUploadSession,
  sweepGeminiImports,
  VideoImportError,
} from "./videoImport.js";
import { runVideoImportStep } from "./recipeImport.service.js";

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
  VIDEO_NOT_CONFIGURED: [503, "Video import is not set up on this server."],
  INVALID_UPLOAD: [400, "That upload could not be found. Try choosing the file again."],
  UPLOAD_FAILED: [
    422,
    "That video did not reach us. Check your connection and try again.",
  ],
  VIDEO_TOO_LARGE: [413, "That video is too large. Keep it under 200MB."],
  VIDEO_UNREADABLE: [422, "We couldn't read that video. Try another file."],
  GEMINI_NOT_CONFIGURED: [503, "Recipe import is not set up on this server."],
  GEMINI_FAILED: [
    502,
    "We couldn't build a recipe from this. Try another page, video or text.",
  ],
  GEMINI_QUOTA: [
    503,
    "The free daily limit for recipe import is used up. It resets at midnight Pacific time, 10:00 in Cairo.",
  ],
  GEMINI_UNAVAILABLE: [
    503,
    "AI recipe import is not available right now. Try again a little later.",
  ],
  GEMINI_BUSY: [
    503,
    "The AI service is busy right now. Try again in a little while.",
  ],
  GEMINI_TIMEOUT: [
    503,
    "Reading this recording took too long. Try again, or use a shorter clip.",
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
  if (error instanceof VideoImportError) {
    const mapped = ERRORS[error.code as RecipeImportErrorCode];

    if (mapped) {
      const [status, message] = mapped;

      res.status(status).json({ success: false, code: error.code, message });

      return;
    }
  }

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

/**
 * One piece of a long recording, sent inline as base64. The client calls this
 * once per piece and joins the answers itself.
 */
export const importAudioPartController = importHandler((body) =>
  importRecipeFromAudioPart(body),
);

/** Opens a resumable upload session so the browser can put the file on Google itself. */
export const createVideoSessionController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  if (!isRecipeExtractionConfigured()) {
    res.status(503).json({
      success: false,
      code: "GEMINI_NOT_CONFIGURED",
      message: ERRORS.GEMINI_NOT_CONFIGURED[1],
    });

    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;

  try {
    const session = await createUploadSession(body.sizeBytes, body.mimeType);

    res.status(200).json({
      success: true,
      uploadUrl: session.uploadUrl,
      displayName: session.displayName,
    });
  } catch (error) {
    fail(res, error);
  }
};

/**
 * One step of the import job. The client polls this: it answers "processing"
 * while Google is still preparing the file, "retry" with the next model when one
 * was busy, and then either the recipe or the failure.
 */
export const videoImportStepController = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  if (!isRecipeExtractionConfigured()) {
    res.status(503).json({
      success: false,
      code: "GEMINI_NOT_CONFIGURED",
      message: ERRORS.GEMINI_NOT_CONFIGURED[1],
    });

    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;

  try {
    const result = await runVideoImportStep(
      body.fileName,
      body.language,
      body.attempt,
      body.displayName,
      body.startedAt,
    );

    res.status(200).json({ success: true, ...result });
  } catch (error) {
    fail(res, error);
  }
};

/**
 * The daily sweep. It only ever deletes this feature's own uploads; the route
 * guard in recipeImport.routes.ts lets the Vercel cron (with the cron secret)
 * and signed-in chefs run it, and reserves `?force=1` for an admin.
 */
export const cleanupImportsController = async (
  _req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const result = await sweepGeminiImports(_req.query.force === "1");

    res.status(200).json({ success: true, ...result });
  } catch (error) {
    fail(res, error);
  }
};
