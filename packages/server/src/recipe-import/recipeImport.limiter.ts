import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextFunction, Request, Response } from "express";

/**
 * One account may start six imports an hour. Each import costs a transcript read
 * and model calls, so this is what stops a single chef from spending the whole
 * free Gemini tier. Redis is used when it is configured, so the count is shared
 * by every serverless instance; otherwise each instance counts in memory.
 *
 * The video import polls a step endpoint every couple of seconds while Google
 * prepares the file, so that one gets its own, wider budget: polling must not
 * eat the import allowance. Starting an import still costs an import.
 */

const WINDOW_MS = 60 * 60 * 1000;

const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

const redis =
  redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

const createLimiter = (
  name: string,
  limit: number,
  message: string,
): ((req: Request, res: Response, next: NextFunction) => Promise<void>) => {
  const shared = redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, "3600 s"),
        prefix: `kinfeast:${name}`,
        analytics: false,
      })
    : null;

  const memoryHits = new Map<string, number[]>();

  const allowInMemory = (key: string): boolean => {
    const now = Date.now();
    const recent = (memoryHits.get(key) ?? []).filter(
      (hit) => now - hit < WINDOW_MS,
    );

    if (recent.length >= limit) {
      memoryHits.set(key, recent);

      return false;
    }

    recent.push(now);
    memoryHits.set(key, recent);

    if (memoryHits.size > 5000) {
      for (const [storedKey, hits] of memoryHits) {
        if (hits.every((hit) => now - hit >= WINDOW_MS)) {
          memoryHits.delete(storedKey);
        }
      }
    }

    return true;
  };

  const refuse = (res: Response): void => {
    res.status(429).json({
      success: false,
      code: "RATE_LIMITED",
      message,
    });
  };

  return async (req, res, next): Promise<void> => {
    const key = req.user?.userId ?? req.ip ?? "unknown";

    if (shared) {
      try {
        const result = await shared.limit(key);

        if (!result.success) {
          refuse(res);

          return;
        }

        next();

        return;
      } catch {
        // A Redis hiccup must not block the feature; the memory count still runs.
      }
    }

    if (!allowInMemory(key)) {
      refuse(res);

      return;
    }

    next();
  };
};

export const recipeImportLimiter = createLimiter(
  "recipe-import",
  6,
  "You have imported several recipes this hour. Try again a little later.",
);

/**
 * Wide enough for one long video's polling plus a few retries, narrow enough
 * that a script cannot hammer the step endpoint for an hour.
 */
export const recipeImportStepLimiter = createLimiter(
  "recipe-import-step",
  400,
  "This import is being polled too often. Give it a moment and try again.",
);
