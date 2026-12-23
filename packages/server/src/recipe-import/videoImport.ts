/**
 * Video imports through Gemini's Files API.
 *
 * The browser uploads the video straight to Google through a resumable session
 * this server creates with the API key, so the key never reaches the browser and
 * the file never passes through this function. The import then runs as a job:
 * every call does one bounded piece of work, because a serverless function is
 * capped around a minute.
 *
 * One import belongs to one key: the key that opens the upload session owns the
 * file, and only that key's project can read it or hand it to a model. So every
 * file call for an import is pinned to that key, and the key's index travels in
 * the display name so a stateless call can find it again.
 *
 * The pool is still used where nothing is owned yet: opening the session (any
 * working key will do) and the sweep's listing.
 */

const GEMINI_FILES_URL = "https://generativelanguage.googleapis.com";
const GEMINI_UPLOAD_URL = `${GEMINI_FILES_URL}/upload/v1beta/files`;

export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
/** The browser extracts the audio first, so what arrives here is small: an hour
 * of 16kHz mono speech is about 22MB. The cap leaves room for a longer file. */
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
export const IMPORT_DISPLAY_PREFIX = "kinfeast-import";
const SWEEP_AGE_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 20_000;

/**
 * One key per Google account, each with its own daily quota. They are read from
 * the environment and never logged, echoed or written anywhere: only the index
 * is ever mentioned.
 */
const KEY_ENV_NAMES = ["GEMINI_API_KEY", "GEMINI_API_KEY_ALT"] as const;

const apiKeys = (): string[] =>
  KEY_ENV_NAMES.map((name) => process.env[name]?.trim() ?? "").filter(
    (key) => key.length > 0,
  );

export const isVideoImportConfigured = (): boolean => apiKeys().length > 0;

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
  // What the browser sends: the speech track pulled out of the video.
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/flac": "flac",
  // Kept so a chef already uploading a video when this ships is not cut off.
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "video/x-m4v": "m4v",
};

export const isAllowedVideoType = (mimeType: string): boolean =>
  Boolean(ALLOWED_MIME[mimeType]);

/** Audio and video have their own ceilings; anything else is not accepted. */
const maxBytesFor = (mimeType: string): number =>
  mimeType.startsWith("audio/") ? MAX_AUDIO_BYTES : MAX_VIDEO_BYTES;

/** Which file operation is running. It only ever appears in a log line. */
type FileOperation =
  | "upload-session"
  | "list-files"
  | "read-file"
  | "delete-file";

/** One attempt's outcome: a value, or why it did not get one. */
interface FileAttemptFailure {
  ok: false;
  status: number;
  message: string;
}

type FileAttempt<T> = { ok: true; value: T } | FileAttemptFailure;

interface FileFailure {
  keyIndex: number;
  status: number;
  message: string;
}

/**
 * A 429, a rejected key or no answer at all says nothing about the request, so
 * the next key gets the whole operation. Anything else is about the request
 * itself, where another key would fail the same way.
 */
const isKeyFailure = (status: number): boolean =>
  status === 0 || status === 401 || status === 403 || status === 429;

/**
 * A file failure is logged the way a model failure is: which key index, which
 * operation, Google's status and its message. The key itself is never printed.
 */
const logFileFailure = (operation: FileOperation, failure: FileFailure): void => {
  console.error(
    "[recipe-import] Gemini file",
    operation,
    "failed: key",
    failure.keyIndex,
    failure.status,
    failure.message.slice(0, 200),
  );
};

const readJson = async <T>(response: Response): Promise<T | null> => {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
};

/** One request to the Files API, with one key. */
const sendFileRequest = async (
  key: string,
  url: string,
  init: RequestInit = {},
): Promise<FileAttempt<Response>> => {
  try {
    const response = await fetch(url, {
      ...init,
      headers: { ...(init.headers ?? {}), "x-goog-api-key": key },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.ok) return { ok: true, value: response };

    const payload = await readJson<{ error?: { message?: string } }>(response);

    return {
      ok: false,
      status: response.status,
      message: payload?.error?.message ?? `HTTP ${response.status}`,
    };
  } catch {
    return { ok: false, status: 0, message: "network" };
  }
};

/**
 * Runs one Files API operation with the key pool: the first key, then the next
 * one when the failure was the key's own. Each key is tried at most once, so an
 * operation can never loop, and the last failure is reported to the caller.
 */
const withKeyPool = async <T>(
  operation: FileOperation,
  attempt: (key: string, keyIndex: number) => Promise<FileAttempt<T>>,
  startKeyIndex = 0,
): Promise<
  { ok: true; value: T; keyIndex: number } | { ok: false; failure: FileFailure }
> => {
  const keys = apiKeys();
  let failure: FileFailure = {
    keyIndex: startKeyIndex,
    status: 0,
    message: "no key configured",
  };

  for (let keyIndex = startKeyIndex; keyIndex < keys.length; keyIndex += 1) {
    const result = await attempt(keys[keyIndex], keyIndex);

    if (result.ok) return { ok: true, value: result.value, keyIndex };

    failure = { keyIndex, status: result.status, message: result.message };
    logFileFailure(operation, failure);

    if (!isKeyFailure(result.status)) break;
  }

  return { ok: false, failure };
};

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

  if (size > maxBytesFor(type)) throw new VideoImportError("VIDEO_TOO_LARGE");

  if (!isAllowedVideoType(type)) throw new VideoImportError("INVALID_UPLOAD");

  const session = await withKeyPool<{ uploadUrl: string; displayName: string }>(
    "upload-session",
    async (key, keyIndex) => {
    // The display name records which key owns this upload, because the browser
    // cannot read Google's reply and every later call needs the same key.
    const displayName = `${IMPORT_DISPLAY_PREFIX}-k${keyIndex}-${Date.now()}`;
    const sent = await sendFileRequest(
      key,
      `${GEMINI_UPLOAD_URL}?uploadType=resumable`,
      {
        method: "POST",
        headers: {
          "x-goog-upload-protocol": "resumable",
          "x-goog-upload-command": "start",
          "x-goog-upload-header-content-length": String(size),
          "x-goog-upload-header-content-type": type,
          "content-type": "application/json",
        },
        body: JSON.stringify({ file: { display_name: displayName } }),
      },
    );

    if (!sent.ok) return sent;

    const uploadUrl = sent.value.headers.get("x-goog-upload-url");

    // Without its URL the session is useless: the browser has nowhere to put
    // the bytes, and no other key can supply one for this upload.
    return uploadUrl
      ? { ok: true, value: { uploadUrl, displayName } }
      : { ok: false, status: sent.value.status, message: "no upload url" };
    },
  );

  if (!session.ok) throw new VideoImportError("GEMINI_FAILED");

  return session.value;
};

/**
 * The key that owns an import, read back from the display name its session set.
 * A name from before this scheme carries no key, and those files were made by
 * the first key, which is also the fallback here.
 */
export const keyIndexFromDisplayName = (displayName: string): number => {
  const match = /^kinfeast-import-k(\d+)-/.exec(displayName);
  const index = match ? Number(match[1]) : 0;

  return Number.isInteger(index) && index >= 0 ? index : 0;
};

/**
 * Runs one Files API operation on the key that owns this import. There is no
 * second key to fall back to: the file lives in this key's project, so another
 * key could not touch it even when it has quota.
 */
const withImportKey = async <T>(
  operation: FileOperation,
  keyIndex: number,
  attempt: (key: string) => Promise<FileAttempt<T>>,
): Promise<{ ok: true; value: T } | { ok: false; failure: FileFailure }> => {
  const key = apiKeys()[keyIndex];

  if (!key) {
    const failure = { keyIndex, status: 0, message: "no key configured" };

    logFileFailure(operation, failure);

    return { ok: false, failure };
  }

  const result = await attempt(key);

  if (result.ok) return { ok: true, value: result.value };

  const failure = { keyIndex, status: result.status, message: result.message };

  logFileFailure(operation, failure);

  return { ok: false, failure };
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

  const keyIndex = keyIndexFromDisplayName(displayName);

  const listed = await withImportKey<GeminiFile | null>(
    "list-files",
    keyIndex,
    async (key) => {
    const url = new URL(`${GEMINI_FILES_URL}/v1beta/files`);

    url.searchParams.set("pageSize", "50");

    const sent = await sendFileRequest(key, url.toString());

    if (!sent.ok) return sent;

    const payload = await readJson<{
      files?: (GeminiFile & { displayName?: string })[];
    }>(sent.value);

    if (!payload) {
      return { ok: false, status: sent.value.status, message: "unreadable answer" };
    }

    const match = (payload.files ?? []).find(
      (file) => file.displayName === displayName && file.name,
    );

    return { ok: true, value: match ?? null };
    },
  );

  if (!listed.ok) throw new VideoImportError("GEMINI_FAILED");

  return listed.value;
};

const filePath = (name: string): string =>
  `${GEMINI_FILES_URL}/v1beta/${name.startsWith("files/") ? name : `files/${name}`}`;

export const readGeminiFile = async (
  name: string,
  keyIndex = 0,
): Promise<GeminiFile> => {
  if (!isVideoImportConfigured()) {
    throw new VideoImportError("VIDEO_NOT_CONFIGURED");
  }

  if (!/^files\/[A-Za-z0-9_-]+$/.test(name)) {
    throw new VideoImportError("INVALID_UPLOAD");
  }

  const read = await withImportKey<GeminiFile>("read-file", keyIndex, async (key) => {
    const sent = await sendFileRequest(key, filePath(name));

    if (!sent.ok) return sent;

    const payload = await readJson<GeminiFile>(sent.value);

    if (!payload?.name) {
      return { ok: false, status: sent.value.status, message: "unreadable answer" };
    }

    return { ok: true, value: payload };
  });

  if (!read.ok) throw new VideoImportError("GEMINI_FAILED");

  return read.value;
};

/**
 * Deletes one uploaded file. A failure here never stops the import, so it is
 * logged and swallowed. `keyIndex` is the key that owns the file: the import's
 * key for a file the import made, or the key whose listing just found it during
 * a sweep.
 */
export const deleteGeminiFile = async (
  name: string,
  keyIndex = 0,
): Promise<void> => {
  const deleted = await withImportKey<null>("delete-file", keyIndex, async (key) => {
    const sent = await sendFileRequest(key, filePath(name), { method: "DELETE" });

    return sent.ok ? { ok: true, value: null } : sent;
  });

  if (!deleted.ok) {
    console.error(
      "[recipe-import] Gemini file delete gave up:",
      name,
      deleted.failure.status,
      deleted.failure.message.slice(0, 200),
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
  let listingKeyIndex = 0;

  try {
    do {
      const url = new URL(`${GEMINI_FILES_URL}/v1beta/files`);

      url.searchParams.set("pageSize", "100");

      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const listed = await withKeyPool<{
        files?: { name?: string; displayName?: string; createTime?: string }[];
        nextPageToken?: string;
      }>("list-files", async (key) => {
        const sent = await sendFileRequest(key, url.toString());

        if (!sent.ok) return sent;

        const payload = await readJson<{
          files?: { name?: string; displayName?: string; createTime?: string }[];
          nextPageToken?: string;
        }>(sent.value);

        if (!payload) {
          return {
            ok: false,
            status: sent.value.status,
            message: "unreadable answer",
          };
        }

        return { ok: true, value: payload };
      });

      if (!listed.ok) break;

      // The key that served this page is the one the deletes below start with.
      listingKeyIndex = listed.keyIndex;

      const files = listed.value.files ?? [];

      scanned += files.length;

      for (const file of files) {
        if (!file.name) continue;
        if (!(file.displayName ?? "").startsWith(IMPORT_DISPLAY_PREFIX)) continue;

        const createdAt = file.createTime ? Date.parse(file.createTime) : NaN;

        if (force || (Number.isFinite(createdAt) && Date.now() - createdAt > SWEEP_AGE_MS)) {
          await deleteGeminiFile(file.name, listingKeyIndex);
          deleted += 1;
        }
      }

      pageToken = listed.value.nextPageToken;
    } while (pageToken);
  } catch (error) {
    console.error(
      "[recipe-import] Gemini sweep failed:",
      error instanceof Error ? error.message : error,
    );
  }

  return { scanned, deleted };
};
