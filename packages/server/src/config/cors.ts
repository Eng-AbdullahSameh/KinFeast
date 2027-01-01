import type { CorsOptions, CorsOptionsDelegate } from "cors";
import type { Request } from "express";

/**
 * The site is a separate Vercel project from this API, so every call the
 * browser makes is cross-origin and only works when this list names the origin
 * the page was loaded from. Anything else gets no CORS headers: the request is
 * still answered (a plain page load or a server-side caller has no origin to
 * check), but a browser cannot read the answer.
 */
const SITE_ORIGINS = [
  "https://kinfeast.vercel.app",
  "https://kinfeast.app",
  "https://www.kinfeast.app",
];

/** The Vite dev server and `vite preview`, so local work keeps working. */
const LOCAL_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:4173",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

/** Preview deployments of the site: kinfeast-<hash>-<scope>.vercel.app. */
const PREVIEW_ORIGIN = /^https:\/\/kinfeast(-[a-z0-9-]+)*\.vercel\.app$/;

/**
 * CORS_ORIGINS adds origins without a code change, comma separated, e.g. a
 * temporary host. It is read per request so a local `.env` works too.
 */
const extraOrigins = (): string[] =>
  (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

const isAllowedOrigin = (origin: string): boolean =>
  SITE_ORIGINS.includes(origin) ||
  LOCAL_ORIGINS.includes(origin) ||
  extraOrigins().includes(origin) ||
  PREVIEW_ORIGIN.test(origin);

const ALLOWED_METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"];

const ALLOWED_HEADERS = ["Content-Type", "Authorization", "X-API-Key"];

/** The public API is documented for third parties, so it stays open to all. */
const isPublicApi = (req: Request): boolean =>
  req.path === "/api/public" || req.path.startsWith("/api/public/");

const publicApiOptions: CorsOptions = {
  origin: "*",
  methods: ALLOWED_METHODS,
  allowedHeaders: ALLOWED_HEADERS,
  // Lets a browser read the public API's rate-limit headers.
  exposedHeaders: ["RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"],
  maxAge: 86400,
};

const siteOptions: CorsOptions = {
  origin: (origin, callback) => {
    // No origin at all: a server-to-server call or a typed URL. Nothing to check.
    if (!origin) {
      callback(null, true);
      return;
    }

    callback(null, isAllowedOrigin(origin));
  },
  methods: ALLOWED_METHODS,
  allowedHeaders: ALLOWED_HEADERS,
  maxAge: 86400,
};

export const corsOptions: CorsOptionsDelegate<Request> = (req, callback) => {
  callback(null, isPublicApi(req) ? publicApiOptions : siteOptions);
};
