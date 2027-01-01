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

/**
 * The server gives the model up to 45 seconds to answer, so the request is
 * given room for that plus the round trip. A cap matters: without one a stuck
 * import left the form spinning on "Reading..." with no error, ever.
 */
const IMPORT_TIMEOUT_MS = 120_000;

const post = async (
  path: string,
  body: Record<string, unknown>,
): Promise<RecipeImportResult> => {
  try {
    const response = await apiClient.post<ImportResponse>(path, body, {
      timeout: IMPORT_TIMEOUT_MS,
    });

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
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        throw new RecipeImportError(
          "IMPORT_TIMEOUT",
          "The import took too long to answer.",
        );
      }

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

export interface VideoStepResult {
  status: "processing" | "done" | "retry" | "failed";
  recipe?: ImportedRecipe;
  nextAttempt?: number;
  attemptsLeft?: number;
  code?: string;
}

/** Opens a resumable upload session on Gemini through our API. */
export async function createVideoUploadSession(
  sizeBytes: number,
  mimeType: string,
): Promise<{ uploadUrl: string; displayName: string }> {
  const response = await apiClient.post<{
    success: boolean;
    uploadUrl?: string;
    displayName?: string;
    code?: string;
    message?: string;
  }>("/recipe-import/video/session", { sizeBytes, mimeType });

  if (
    !response.data.success ||
    !response.data.uploadUrl ||
    !response.data.displayName
  ) {
    throw new RecipeImportError(
      response.data.code ?? "IMPORT_FAILED",
      response.data.message ?? "Unable to start the upload.",
    );
  }

  return {
    uploadUrl: response.data.uploadUrl,
    displayName: response.data.displayName,
  };
}

export interface UploadedVideo {
  name: string;
  uri: string;
}

/**
 * Puts the file straight on Google. The URL is a capability from our API, so no
 * key travels with it, and the bytes never touch our function.
 *
 * It resolves null when the browser cannot read Google's reply: that reply
 * carries no Access-Control-Allow-Origin, so a finished upload and a refused
 * one look identical here. The server settles which it was.
 */
export const uploadVideoToGemini = async (
  uploadUrl: string,
  file: Blob,
  onProgress?: (percent: number) => void,
): Promise<UploadedVideo | null> =>
  new Promise<UploadedVideo | null>((resolve) => {
    const request = new XMLHttpRequest();

    request.open("POST", uploadUrl);
    request.setRequestHeader("x-goog-upload-command", "upload, finalize");
    request.setRequestHeader("x-goog-upload-offset", "0");
    request.setRequestHeader("content-type", file.type || "audio/mpeg");

    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onerror = () => resolve(null);

    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        resolve(null);

        return;
      }

      try {
        const parsed = JSON.parse(request.responseText) as {
          file?: { name?: string; uri?: string };
        };

        if (!parsed.file?.name || !parsed.file.uri) throw new Error("no file");

        resolve({ name: parsed.file.name, uri: parsed.file.uri });
      } catch {
        resolve(null);
      }
    };

    request.send(file);
  });

/**
 * One piece of a long recording, sent inside the request as base64 audio. No
 * upload session and no file on Google's side: the model reads it and answers.
 */
export async function importRecipeFromAudioChunk(
  audioBase64: string,
  mimeType: string,
  language: "ar" | "en",
  index: number,
  total: number,
): Promise<ImportedRecipe> {
  try {
    const response = await apiClient.post<ImportResponse>(
      "/recipe-import/audio/part",
      { audio: audioBase64, mimeType, language, index, total },
      // A piece is read by the model in one call; give it room to answer.
      { timeout: 260_000 },
    );

    if (!response.data.success || !response.data.recipe) {
      throw new RecipeImportError(
        response.data.code ?? "IMPORT_FAILED",
        response.data.message ?? "Unable to import this recipe.",
      );
    }

    return response.data.recipe;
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
}

/** One step of the import job: wait for the file, or run one model attempt. */
export async function runVideoImportStep(
  fileName: string,
  language: "ar" | "en",
  attempt: number,
  displayName?: string,
  startedAt?: number,
): Promise<VideoStepResult> {
  const response = await apiClient.post<VideoStepResult & { success?: boolean }>(
    "/recipe-import/video/step",
    { fileName, language, attempt, displayName, startedAt },
  );

  return response.data;
}
