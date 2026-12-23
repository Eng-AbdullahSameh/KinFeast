/**
 * Pulls the speech out of a video in the browser, before anything is uploaded.
 *
 * The import only ever needs what is said, and a video is mostly pictures: ten
 * minutes of it can be 200MB, while the same ten minutes as 16kHz mono audio is
 * about 4MB. ffmpeg.wasm runs the extraction on the chef's own device, so the
 * video never travels anywhere and the upload stays small enough for a longer
 * recording.
 *
 * The tool is loaded from a CDN the first time a chef imports a video, so it
 * costs nothing until then. If it cannot load or cannot read the file (an old
 * phone, a huge file, an unusual container), the caller gets an
 * AudioExtractionError and shows the fallback copy instead of failing silently.
 */

const CDN = "https://cdn.jsdelivr.net/npm";
const CORE_VERSION = "0.12.6";

/**
 * The extractor's own files ship with the site (public/ffmpeg), because the
 * library starts a Worker and a browser will not start one from another origin.
 * Only the core stays on the CDN, and it is fetched into a blob, which is the
 * same origin as this page.
 */
const EXTRACTOR_ENTRY = "/ffmpeg/index.js";

/** What the extracted file is: mono, 16kHz, 48kbps MP3, which is speech-sized. */
export const SPEECH_MIME = "audio/mpeg";
const SPEECH_RATE = "16000";
const SPEECH_BITRATE = "48k";

export type AudioExtractionFailure = "unavailable" | "failed";

export class AudioExtractionError extends Error {
  readonly reason: AudioExtractionFailure;

  constructor(reason: AudioExtractionFailure) {
    super(reason);
    this.reason = reason;
  }
}

interface FfmpegLike {
  load: (config: { coreURL: string; wasmURL: string }) => Promise<void>;
  writeFile: (path: string, data: Uint8Array) => Promise<boolean>;
  exec: (args: string[]) => Promise<number>;
  readFile: (path: string) => Promise<Uint8Array | string>;
  deleteFile: (path: string) => Promise<boolean>;
}

let loaded: Promise<FfmpegLike> | null = null;

/** Loads the tool once per page; a failure is not cached, so a retry can work. */
const loadFfmpeg = (): Promise<FfmpegLike> => {
  if (!loaded) {
    loaded = (async () => {
      const { FFmpeg } = await import(/* @vite-ignore */ EXTRACTOR_ENTRY);
      const core = `${CDN}/@ffmpeg/core@${CORE_VERSION}/dist/esm`;
      const ffmpeg = new FFmpeg() as FfmpegLike;

      await ffmpeg.load({
        coreURL: await toBlobURL(`${core}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${core}/ffmpeg-core.wasm`, "application/wasm"),
      });

      return ffmpeg;
    })().catch(() => {
      loaded = null;
      throw new AudioExtractionError("unavailable");
    });
  }

  return loaded;
};

/**
 * Hands the core to the worker as a same-origin blob, which is how the library
 * expects to receive it. Fetching it here also means the failure is ours to
 * report rather than a cross-origin import error.
 */
const toBlobURL = async (url: string, mimeType: string): Promise<string> => {
  const response = await fetch(url);

  if (!response.ok) throw new AudioExtractionError("unavailable");

  return URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: mimeType }));
};

const extensionOf = (file: File): string => {
  const fromName = file.name.includes(".")
    ? file.name.split(".").pop()!.toLowerCase()
    : "";

  if (/^[a-z0-9]{2,5}$/.test(fromName)) return fromName;

  if (file.type.includes("quicktime")) return "mov";
  if (file.type.includes("webm")) return "webm";
  if (file.type.includes("matroska")) return "mkv";

  return "mp4";
};

/**
 * Returns the video's audio as a small MP3. The video bytes stay in the page:
 * they are handed to the extractor, and the result is the only thing uploaded.
 */
export const extractSpeechAudio = async (file: File): Promise<Blob> => {
  const ffmpeg = await loadFfmpeg();
  const input = `video.${extensionOf(file)}`;
  const output = "speech.mp3";

  try {
    await ffmpeg.writeFile(input, new Uint8Array(await file.arrayBuffer()));

    const code = await ffmpeg.exec([
      "-i",
      input,
      "-vn",
      "-ac",
      "1",
      "-ar",
      SPEECH_RATE,
      "-b:a",
      SPEECH_BITRATE,
      "-f",
      "mp3",
      output,
    ]);

    if (code !== 0) throw new AudioExtractionError("failed");

    const data = await ffmpeg.readFile(output);

    if (typeof data === "string" || data.byteLength === 0) {
      throw new AudioExtractionError("failed");
    }

    // A fresh buffer keeps the Blob independent of the extractor's memory.
    const copy = new Uint8Array(data.byteLength);

    copy.set(data);

    return new Blob([copy.buffer as ArrayBuffer], { type: SPEECH_MIME });
  } catch (error) {
    if (error instanceof AudioExtractionError) throw error;

    throw new AudioExtractionError("failed");
  } finally {
    await ffmpeg.deleteFile(input).catch(() => undefined);
    await ffmpeg.deleteFile(output).catch(() => undefined);
  }
};
