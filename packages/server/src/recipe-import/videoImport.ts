import crypto from "node:crypto";

import cloudinary from "../config/cloudinary.js";

/**
 * Video imports. The browser uploads the file straight to Cloudinary with a
 * signature minted here, so the file never travels through this function and
 * the API secret never leaves the server. The server then reads the video back,
 * hands the bytes to Gemini's Files API, and deletes both copies when it is
 * done: on success, on failure, and when the request dies.
 */

const IMPORT_FOLDER = "kinfeast/imports";
const SIGNATURE_LIFETIME_SECONDS = 600;
const ALLOWED_FORMATS = "mp4,mov,webm,m4v";
const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 60_000;
const JANITOR_AGE_MS = 24 * 60 * 60 * 1000;

const GEMINI_FILES_URL = "https://generativelanguage.googleapis.com";
const GEMINI_UPLOAD_URL = `${GEMINI_FILES_URL}/upload/v1beta/files`;

const apiKey = (): string => process.env.GEMINI_API_KEY?.trim() ?? "";
const cloudName = (): string => process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
const cloudApiKey = (): string => process.env.CLOUDINARY_API_KEY?.trim() ?? "";
const cloudApiSecret = (): string =>
  process.env.CLOUDINARY_API_SECRET?.trim() ?? "";

export const isVideoImportConfigured = (): boolean =>
  Boolean(apiKey() && cloudName() && cloudApiKey() && cloudApiSecret());

export type VideoImportErrorCode =
  | "VIDEO_NOT_CONFIGURED"
  | "INVALID_UPLOAD"
  | "VIDEO_TOO_LARGE"
  | "VIDEO_UNREADABLE"
  | "GEMINI_NOT_CONFIGURED"
  | "GEMINI_FAILED";

export class VideoImportError extends Error {
  readonly code: VideoImportErrorCode;

  constructor(code: VideoImportErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  uploadUrl: string;
  folder: string;
  allowedFormats: string;
  timestamp: number;
  signature: string;
}

const signParams = (params: Record<string, string | number>): string => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${toSign}${cloudApiSecret()}`)
    .digest("hex");
};

export const createUploadSignature = (): UploadSignature => {
  if (!isVideoImportConfigured()) {
    throw new VideoImportError("VIDEO_NOT_CONFIGURED");
  }

  const timestamp = Math.floor(Date.now() / 1000) + SIGNATURE_LIFETIME_SECONDS;
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    folder: IMPORT_FOLDER,
    timestamp,
  };

  return {
    cloudName: cloudName(),
    apiKey: cloudApiKey(),
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName()}/video/upload`,
    folder: IMPORT_FOLDER,
    allowedFormats: ALLOWED_FORMATS,
    timestamp,
    signature: signParams(params),
  };
};

const assertOwnUpload = (publicId: string, format: string): void => {
  if (
    !publicId.startsWith(`${IMPORT_FOLDER}/`) ||
    publicId.includes("..") ||
    !/^[A-Za-z0-9/_-]+$/.test(publicId) ||
    !/^[A-Za-z0-9]+$/.test(format)
  ) {
    throw new VideoImportError("INVALID_UPLOAD");
  }
};

const deliveryUrl = (publicId: string, format: string): string =>
  `https://res.cloudinary.com/${cloudName()}/video/upload/${publicId}.${format}`;

/** Removes the Cloudinary copy; safe to call more than once. */
export const deleteCloudinaryVideo = async (
  publicId: string,
  format: string,
): Promise<void> => {
  try {
    assertOwnUpload(publicId, format);

    await cloudinary.uploader.destroy(publicId, {
      resource_type: "video",
      invalidate: true,
    });
  } catch (error) {
    console.error(
      "[recipe-import] Cloudinary delete failed:",
      publicId,
      error instanceof Error ? error.message : error,
    );
  }
};

const downloadVideo = async (
  publicId: string,
  format: string,
): Promise<{ bytes: Buffer; mimeType: string }> => {
  let response: Response;

  try {
    response = await fetch(deliveryUrl(publicId, format), {
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
  } catch {
    throw new VideoImportError("VIDEO_UNREADABLE");
  }

  if (!response.ok) throw new VideoImportError("VIDEO_UNREADABLE");

  const declaredLength = Number(response.headers.get("content-length") ?? "0");

  if (declaredLength > MAX_VIDEO_BYTES) {
    throw new VideoImportError("VIDEO_TOO_LARGE");
  }

  const bytes = Buffer.from(await response.arrayBuffer());

  if (bytes.byteLength === 0) throw new VideoImportError("VIDEO_UNREADABLE");

  if (bytes.byteLength > MAX_VIDEO_BYTES) {
    throw new VideoImportError("VIDEO_TOO_LARGE");
  }

  const mimeType =
    format === "mov"
      ? "video/quicktime"
      : format === "webm"
        ? "video/webm"
        : "video/mp4";

  return { bytes, mimeType };
};

interface GeminiFile {
  name: string;
  uri: string;
  state?: string;
}

/** Hands the bytes to Gemini's Files API and returns the file it stored. */
const uploadToGemini = async (
  bytes: Buffer,
  mimeType: string,
): Promise<GeminiFile> => {
  const startResponse = await fetch(
    `${GEMINI_UPLOAD_URL}?uploadType=resumable`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey(),
        "x-goog-upload-protocol": "resumable",
        "x-goog-upload-command": "start",
        "x-goog-upload-header-content-length": String(bytes.byteLength),
        "x-goog-upload-header-content-type": mimeType,
        "content-type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: "kinfeast-import" } }),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    },
  );

  if (!startResponse.ok) throw new VideoImportError("GEMINI_FAILED");

  const uploadUrl = startResponse.headers.get("x-goog-upload-url");

  if (!uploadUrl) throw new VideoImportError("GEMINI_FAILED");

  const uploadResponse = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "x-goog-upload-command": "upload, finalize",
      "x-goog-upload-offset": "0",
      "content-type": mimeType,
    },
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  });

  if (!uploadResponse.ok) throw new VideoImportError("GEMINI_FAILED");

  const payload = (await uploadResponse.json()) as { file?: GeminiFile };

  if (!payload.file?.name || !payload.file.uri) {
    throw new VideoImportError("GEMINI_FAILED");
  }

  return payload.file;
};

const waitForGeminiFile = async (file: GeminiFile): Promise<void> => {
  if (file.state === "ACTIVE") return;

  for (let attempt = 0; attempt < 20; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const response = await fetch(
      `${GEMINI_FILES_URL}/v1beta/${file.name.replace(/^files\//, "files/")}`,
      {
        headers: { "x-goog-api-key": apiKey() },
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
      },
    );

    if (!response.ok) continue;

    const state = ((await response.json()) as GeminiFile).state;

    if (state === "ACTIVE") return;

    if (state === "FAILED") throw new VideoImportError("GEMINI_FAILED");
  }

  throw new VideoImportError("GEMINI_FAILED");
};

export const deleteGeminiFile = async (name: string): Promise<void> => {
  try {
    await fetch(`${GEMINI_FILES_URL}/v1beta/${name}`, {
      method: "DELETE",
      headers: { "x-goog-api-key": apiKey() },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error(
      "[recipe-import] Gemini file delete failed:",
      name,
      error instanceof Error ? error.message : error,
    );
  }
};

export interface PreparedVideo {
  file: GeminiFile;
  cleanup: () => Promise<void>;
}

/**
 * Downloads the uploaded video and hands it to Gemini. The returned cleanup
 * closes both copies and can be called more than once.
 */
export const prepareVideoForGemini = async (
  rawPublicId: unknown,
  rawFormat: unknown,
): Promise<PreparedVideo> => {
  if (!isVideoImportConfigured()) {
    throw new VideoImportError("VIDEO_NOT_CONFIGURED");
  }

  const publicId = typeof rawPublicId === "string" ? rawPublicId.trim() : "";
  const format = typeof rawFormat === "string" ? rawFormat.trim().toLowerCase() : "";

  assertOwnUpload(publicId, format);

  let cleanupDone = false;

  const cleanup = async (): Promise<void> => {
    if (cleanupDone) return;

    cleanupDone = true;

    await deleteCloudinaryVideo(publicId, format);
  };

  try {
    const { bytes, mimeType } = await downloadVideo(publicId, format);
    const file = await uploadToGemini(bytes, mimeType);

    return {
      file,
      cleanup: async () => {
        await deleteGeminiFile(file.name);
        await cleanup();
      },
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
};

export const geminiFilePart = (file: GeminiFile) => ({
  fileData: { mimeType: "video/mp4", fileUri: file.uri },
});

export const activateGeminiFile = waitForGeminiFile;

/**
 * Deletes anything left in the import folder that is more than a day old: the
 * safety net for a request that died before it could clean up after itself.
 */
export const sweepStaleImports = async (): Promise<{
  scanned: number;
  deleted: number;
}> => {
  if (!isVideoImportConfigured()) {
    return { scanned: 0, deleted: 0 };
  }

  let scanned = 0;
  let deleted = 0;
  let nextCursor: string | undefined;

  try {
    do {
      const page = (await cloudinary.api.resources({
        type: "upload",
        resource_type: "video",
        prefix: `${IMPORT_FOLDER}/`,
        max_results: 100,
        next_cursor: nextCursor,
      })) as {
        resources?: { public_id: string; created_at: string }[];
        next_cursor?: string;
      };

      const resources = page.resources ?? [];

      scanned += resources.length;

      for (const resource of resources) {
        const createdAt = Date.parse(resource.created_at);

        if (Number.isFinite(createdAt) && Date.now() - createdAt > JANITOR_AGE_MS) {
          await cloudinary.uploader.destroy(resource.public_id, {
            resource_type: "video",
            invalidate: true,
          });

          deleted += 1;
        }
      }

      nextCursor = page.next_cursor;
    } while (nextCursor);
  } catch (error) {
    console.error(
      "[recipe-import] janitor failed:",
      error instanceof Error ? error.message : error,
    );
  }

  return { scanned, deleted };
};
