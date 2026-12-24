import { Ratelimit } from "@upstash/ratelimit";
import { rateLimit } from "express-rate-limit";
import { redis as sharedRedis } from "./redis.js";
import type { RequestHandler } from "express";
import helmet from "helmet";

/**
 * The API only ever answers with JSON, so it needs the transport hardening and
 * none of the HTML-oriented policies. Resources stay cross-origin because the
 * site is served from a different host than the API.
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  referrerPolicy: { policy: "no-referrer" },
});

const redis = sharedRedis;

/**
 * "redis" means every serverless instance shares one counter. "memory" is the
 * fallback when the Upstash variables are missing: it still limits, but each
 * instance keeps its own count and forgets it when it recycles.
 */
export const rateLimitStore: "redis" | "memory" = redis ? "redis" : "memory";

type Window = Parameters<typeof Ratelimit.slidingWindow>[1];

const apiLimit = { tokens: 180, window: "60 s" as Window, prefix: "kinfeast:api" };
const authLimit = { tokens: 25, window: "900 s" as Window, prefix: "kinfeast:auth" };
const publicLimit = { tokens: 120, window: "60 s" as Window, prefix: "kinfeast:public" };

const build = (config: { tokens: number; window: Window; prefix: string }) =>
  redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(config.tokens, config.window),
        prefix: config.prefix,
        analytics: false,
      })
    : null;

const apiStore = build(apiLimit);
const authStore = build(authLimit);
const publicStore = build(publicLimit);

const setRateHeaders = (
  res: Parameters<RequestHandler>[1],
  limit: number,
  remaining: number,
  reset: number,
) => {
  res.setHeader("RateLimit-Limit", String(limit));
  res.setHeader("RateLimit-Remaining", String(Math.max(0, remaining)));
  res.setHeader(
    "RateLimit-Reset",
    String(Math.max(0, Math.ceil((reset - Date.now()) / 1000))),
  );
};

/** Counts every request. Used for the whole API and the public API. */
const countingMiddleware = (
  limiter: Ratelimit | null,
  fallback: RequestHandler,
  message: { success: boolean; message: string },
): RequestHandler => {
  if (!limiter) return fallback;

  return async (req, res, next) => {
    try {
      const result = await limiter.limit(req.ip ?? "unknown");
      setRateHeaders(res, result.limit, result.remaining, result.reset);

      if (!result.success) {
        res.status(429).json(message);
        return;
      }

      next();
    } catch {
      // A Redis hiccup must not take the API down; the memory limit still runs.
      fallback(req, res, next);
    }
  };
};

/**
 * Only failed attempts count, so a person signing in normally is never locked
 * out: the counter is read first, and only a 4xx answer increments it.
 */
const failedAttemptsMiddleware = (
  limiter: Ratelimit | null,
  fallback: RequestHandler,
  message: { success: boolean; message: string },
): RequestHandler => {
  if (!limiter) return fallback;

  return async (req, res, next) => {
    const key = req.ip ?? "unknown";

    try {
      const remaining = await limiter.getRemaining(key);
      setRateHeaders(res, authLimit.tokens, remaining.remaining, remaining.reset);

      if (remaining.remaining <= 0) {
        res.status(429).json(message);
        return;
      }

      res.on("finish", () => {
        if (res.statusCode >= 400) {
          void limiter.limit(key).catch(() => undefined);
        }
      });

      next();
    } catch {
      fallback(req, res, next);
    }
  };
};

/** Whole API: generous for a browsing session, low enough to blunt scraping. */
export const apiLimiter = countingMiddleware(
  apiStore,
  rateLimit({
    windowMs: 60 * 1000,
    limit: apiLimit.tokens,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please slow down and try again shortly.",
    },
  }),
  {
    success: false,
    message: "Too many requests. Please slow down and try again shortly.",
  },
);

/** Sign-in, sign-up and password reset: small enough to make guessing useless. */
export const authLimiter = failedAttemptsMiddleware(
  authStore,
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: authLimit.tokens,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
      success: false,
      message: "Too many attempts. Wait a few minutes and try again.",
    },
  }),
  {
    success: false,
    message: "Too many attempts. Wait a few minutes and try again.",
  },
);

/** Public API with a key: per-key limits live in the key itself, this caps the IP. */
export const publicApiLimiter = countingMiddleware(
  publicStore,
  rateLimit({
    windowMs: 60 * 1000,
    limit: publicLimit.tokens,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests for this API key.",
    },
  }),
  {
    success: false,
    message: "Too many requests for this API key.",
  },
);
