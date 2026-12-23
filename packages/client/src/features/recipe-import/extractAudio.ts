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

/**
 * Past five minutes a recording is split, and each piece travels inline in the
 * model request instead of through an upload session. Five minutes at 48kbps is
 * about 1.8MB, so a piece is comfortably inside both Vercel's request limit and
 * the model's inline limit.
 */
export const CHUNK_THRESHOLD_SECONDS = 5 * 60;
const CHUNK_SECONDS = 5 * 60;
const MAX_PARTS = 24;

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
 * Starts the extractor's download in the background, so the first import of a
 * video does not wait for it. The add-recipe page calls this when it opens: the
 * chef fills the form while the core arrives. A failure is ignored here, because
 * the import reports it properly if it happens again.
 */
export const preloadSpeechAudio = (): void => {
  void loadFfmpeg().catch(() => undefined);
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

const blobFrom = (data: Uint8Array): Blob => {
  // A fresh buffer keeps the Blob independent of the extractor's memory.
  const copy = new Uint8Array(data.byteLength);

  copy.set(data);

  return new Blob([copy.buffer as ArrayBuffer], { type: SPEECH_MIME });
};

/**
 * Returns the video's audio as one MP3, or as a few pieces when the recording is
 * long. The video bytes stay in the page: they are handed to the extractor, and
 * only the audio (or its pieces) leaves it.
 */
export const extractSpeechAudio = async (
  file: File,
  seconds: number | null = null,
): Promise<Blob[]> => {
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

    const whole = blobFrom(data);

    if (seconds === null || seconds <= CHUNK_THRESHOLD_SECONDS) return [whole];

    // Long recording: cut it into equal pieces without re-encoding, so the
    // model reads a few short files instead of one large one.
    const split = await ffmpeg.exec([
      "-i",
      output,
      "-f",
      "segment",
      "-segment_time",
      String(CHUNK_SECONDS),
      "-c",
      "copy",
      "part%03d.mp3",
    ]);

    if (split !== 0) return [whole];

    const pieces: Blob[] = [];

    for (let index = 0; index < MAX_PARTS; index += 1) {
      const name = `part${String(index).padStart(3, "0")}.mp3`;

      try {
        const part = await ffmpeg.readFile(name);

        if (typeof part === "string" || part.byteLength === 0) break;

        pieces.push(blobFrom(part));
      } catch {
        break;
      }
    }

    return pieces.length > 0 ? pieces : [whole];
  } catch (error) {
    if (error instanceof AudioExtractionError) throw error;

    throw new AudioExtractionError("failed");
  } finally {
    await ffmpeg.deleteFile(input).catch(() => undefined);
    await ffmpeg.deleteFile(output).catch(() => undefined);

    for (let index = 0; index < MAX_PARTS; index += 1) {
      await ffmpeg
        .deleteFile(`part${String(index).padStart(3, "0")}.mp3`)
        .catch(() => undefined);
    }
  }
};
