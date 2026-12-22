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

export interface VideoUploadSignature {
  cloudName: string;
  apiKey: string;
  uploadUrl: string;
  folder: string;
  allowedFormats: string;
  timestamp: number;
  signature: string;
}

interface SignatureResponse {
  success: boolean;
  upload?: VideoUploadSignature;
  code?: string;
  message?: string;
}

/** A short-lived signature so the browser can upload straight to Cloudinary. */
export async function requestVideoUploadSignature(): Promise<VideoUploadSignature> {
  const response = await apiClient.post<SignatureResponse>(
    "/recipe-import/video/signature",
  );

  if (!response.data.success || !response.data.upload) {
    throw new RecipeImportError(
      response.data.code ?? "IMPORT_FAILED",
      response.data.message ?? "Unable to start the upload.",
    );
  }

  return response.data.upload;
}

export interface UploadedVideo {
  publicId: string;
  format: string;
}

/**
 * Posts the file straight to Cloudinary, never through our API: the function
 * body cap is far smaller than a video.
 */
export const uploadVideoToCloudinary = async (
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadedVideo> => {
  const signature = await requestVideoUploadSignature();
  const body = new FormData();

  body.append("file", file);
  body.append("api_key", signature.apiKey);
  body.append("timestamp", String(signature.timestamp));
  body.append("signature", signature.signature);
  body.append("folder", signature.folder);
  body.append("allowed_formats", signature.allowedFormats);

  return new Promise<UploadedVideo>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.open("POST", signature.uploadUrl);

    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onerror = () =>
      reject(
        new RecipeImportError("UPLOAD_FAILED", "Unable to upload that video."),
      );

    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(
          new RecipeImportError("UPLOAD_FAILED", "Unable to upload that video."),
        );

        return;
      }

      try {
        const parsed = JSON.parse(request.responseText) as {
          public_id?: string;
          format?: string;
        };

        if (!parsed.public_id) throw new Error("missing id");

        resolve({
          publicId: parsed.public_id,
          format: parsed.format ?? file.name.split(".").pop() ?? "mp4",
        });
      } catch {
        reject(
          new RecipeImportError("UPLOAD_FAILED", "Unable to upload that video."),
        );
      }
    };

    request.send(body);
  });
};

/** Turns the uploaded video into the form fields. The server deletes both copies. */
export const importRecipeFromVideo = (
  publicId: string,
  format: string,
  language: "ar" | "en",
): Promise<RecipeImportResult> =>
  post("/recipe-import/video", { publicId, format, language });
