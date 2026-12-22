/**
 * Video imports through Gemini's Files API.
 *
 * The browser uploads the video straight to Google through a resumable session
 * this server creates with the API key, so the key never reaches the browser and
 * the file never passes through this function. The import then runs as a job:
 * every call does one bounded piece of work, because a serverless function is
 * capped around a minute.
 */

const GEMINI_FILES_URL = "https://generativelanguage.googleapis.com";
const GEMINI_UPLOAD_URL = `${GEMINI_FILES_URL}/upload/v1beta/files`;

export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
export const IMPORT_DISPLAY_PREFIX = "kinfeast-import";
const SWEEP_AGE_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 20_000;

const apiKey = (): string => process.env.GEMINI_API_KEY?.trim() ?? "";

export const isVideoImportConfigured = (): boolean => apiKey().length > 0;

export type VideoImportErrorCode =
  | "VIDEO_NOT_CONFIGURED"
  | "INVALID_UPLOAD"
  | "VIDEO_TOO_LARGE"
  | "VIDEO_UNREADABLE"
  | "GEMINI_FAILED";

export class VideoImportError extends Error {
  readonly code: VideoImportErrorCode;

  constructor(code: VideoImportErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface GeminiFile {
  name: string;
  uri: string;
  state?: string;
  mimeType?: string;
}

const ALLOWED_MIME: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "video/x-m4v": "m4v",
};

export const isAllowedVideoType = (mimeType: string): boolean =>
  Boolean(ALLOWED_MIME[mimeType]);

/**
 * Opens a resumable upload session. The URL it returns is a capability: the
 * browser puts the bytes there and needs no key of its own.
 */
export const createUploadSession = async (
  sizeBytes: unknown,
  mimeType: unknown,
): Promise<{ uploadUrl: string; displayName: string }> => {
  if (!isVideoImportConfigured()) {
    throw new VideoImportError("VIDEO_NOT_CONFIGURED");
  }

  const size = typeof sizeBytes === "number" ? sizeBytes : Number(sizeBytes);
  const type = typeof mimeType === "string" ? mimeType.trim() : "";

  if (!Number.isFinite(size) || size <= 0) {
    throw new VideoImportError("INVALID_UPLOAD");
  }

  if (size > MAX_VIDEO_BYTES) throw new VideoImportError("VIDEO_TOO_LARGE");

  if (!isAllowedVideoType(type)) throw new VideoImportError("INVALID_UPLOAD");

  const displayName = `${IMPORT_DISPLAY_PREFIX}-${Date.now()}`;

  let response: Response;

  try {
    response = await fetch(`${GEMINI_UPLOAD_URL}?uploadType=resumable`, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey(),
        "x-goog-upload-protocol": "resumable",
        "x-goog-upload-command": "start",
        "x-goog-upload-header-content-length": String(size),
        "x-goog-upload-header-content-type": type,
        "content-type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new VideoImportError("GEMINI_FAILED");
  }

  const uploadUrl = response.headers.get("x-goog-upload-url");

  if (!response.ok || !uploadUrl) throw new VideoImportError("GEMINI_FAILED");

  return { uploadUrl, displayName };
};

/**
 * Finds the file the browser just uploaded.
 *
 * The browser cannot read Google's answer to its upload: the successful reply
 * carries no Access-Control-Allow-Origin, so the page is not allowed to see the
 * file name. The name it needs is the display name the session set before the
 * upload started, so the server looks it up here instead.
 */
export const findGeminiFileByDisplayName = async (
  displayName: string,
): Promise<GeminiFile | null> => {
  if (!isVideoImportConfigured()) {
    throw new VideoImportError("VIDEO_NOT_CONFIGURED");
  }

  if (!displayName.startsWith(IMPORT_DISPLAY_PREFIX)) {
    throw new VideoImportError("INVALID_UPLOAD");
  }

  let response: Response;

  try {
    const url = new URL(`${GEMINI_FILES_URL}/v1beta/files`);

    url.searchParams.set("pageSize", "50");

    response = await fetch(url, {
      headers: { "x-goog-api-key": apiKey() },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new VideoImportError("GEMINI_FAILED");
  }

  if (!response.ok) throw new VideoImportError("GEMINI_FAILED");

  const payload = (await response.json()) as {
    files?: (GeminiFile & { displayName?: string })[];
  };

  const match = (payload.files ?? []).find(
    (file) => file.displayName === displayName && file.name,
  );

  return match ?? null;
};

const filePath = (name: string): string =>
  `${GEMINI_FILES_URL}/v1beta/${name.startsWith("files/") ? name : `files/${name}`}`;

export const readGeminiFile = async (name: string): Promise<GeminiFile> => {
  if (!isVideoImportConfigured()) {
    throw new VideoImportError("VIDEO_NOT_CONFIGURED");
  }

  if (!/^files\/[A-Za-z0-9_-]+$/.test(name)) {
    throw new VideoImportError("INVALID_UPLOAD");
  }

  let response: Response;

  try {
    response = await fetch(filePath(name), {
      headers: { "x-goog-api-key": apiKey() },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new VideoImportError("GEMINI_FAILED");
  }

  if (!response.ok) throw new VideoImportError("GEMINI_FAILED");

  const payload = (await response.json()) as GeminiFile;

  if (!payload?.name) throw new VideoImportError("GEMINI_FAILED");

  return payload;
};

export const deleteGeminiFile = async (name: string): Promise<void> => {
  try {
    await fetch(filePath(name), {
      method: "DELETE",
      headers: { "x-goog-api-key": apiKey() },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error(
      "[recipe-import] Gemini file delete failed:",
      name,
      error instanceof Error ? error.message : error,
    );
  }
};

/**
 * Deletes this feature's uploaded files older than ten minutes. Ten minutes is
 * how long a failed import's file is kept so the chef can retry on it without
 * uploading again; anything older is a leftover. Google also removes Files API
 * uploads on its own after 48 hours.
 */
export const sweepGeminiImports = async (
  force = false,
): Promise<{
  scanned: number;
  deleted: number;
}> => {
  if (!isVideoImportConfigured()) return { scanned: 0, deleted: 0 };

  let scanned = 0;
  let deleted = 0;
  let pageToken: string | undefined;

  try {
    do {
      const url = new URL(`${GEMINI_FILES_URL}/v1beta/files`);

      url.searchParams.set("pageSize", "100");

      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const response = await fetch(url, {
        headers: { "x-goog-api-key": apiKey() },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) break;

      const payload = (await response.json()) as {
        files?: { name?: string; displayName?: string; createTime?: string }[];
        nextPageToken?: string;
      };

      const files = payload.files ?? [];

      scanned += files.length;

      for (const file of files) {
        if (!file.name) continue;
        if (!(file.displayName ?? "").startsWith(IMPORT_DISPLAY_PREFIX)) continue;

        const createdAt = file.createTime ? Date.parse(file.createTime) : NaN;

        if (force || (Number.isFinite(createdAt) && Date.now() - createdAt > SWEEP_AGE_MS)) {
          await deleteGeminiFile(file.name);
          deleted += 1;
        }
      }

      pageToken = payload.nextPageToken;
    } while (pageToken);
  } catch (error) {
    console.error(
      "[recipe-import] Gemini sweep failed:",
      error instanceof Error ? error.message : error,
    );
  }

  return { scanned, deleted };
};
