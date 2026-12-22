import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextFunction, Request, Response } from "express";

/**
 * One account may run six imports an hour. Each import costs a transcript read
 * and a model call, so this is what stops a single chef from spending the whole
 * free Gemini tier. Redis is used when it is configured, so the count is shared
 * by every serverless instance; otherwise each instance counts in memory.
 */

const LIMIT = 6;
const WINDOW_MS = 60 * 60 * 1000;
const MESSAGE =
  "You have imported several recipes this hour. Try again a little later.";

const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

const limiter =
  redisUrl && redisToken
    ? new Ratelimit({
        redis: new Redis({ url: redisUrl, token: redisToken }),
        limiter: Ratelimit.slidingWindow(LIMIT, "3600 s"),
        prefix: "kinfeast:recipe-import",
        analytics: false,
      })
    : null;

const memoryHits = new Map<string, number[]>();

const allowInMemory = (key: string): boolean => {
  const now = Date.now();
  const recent = (memoryHits.get(key) ?? []).filter(
    (hit) => now - hit < WINDOW_MS,
  );

  if (recent.length >= LIMIT) {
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
    message: MESSAGE,
  });
};

export const recipeImportLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const key = req.user?.userId ?? req.ip ?? "unknown";

  if (limiter) {
    try {
      const result = await limiter.limit(key);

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
