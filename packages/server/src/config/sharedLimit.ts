import { Ratelimit } from "@upstash/ratelimit";

import { redis } from "./redis.js";

type Window = `${number} s`;

const limiters = new Map<string, Ratelimit>();

/**
 * Counts one hit in the shared Upstash store, so every serverless instance sees
 * the same number. Returns null when Redis is missing or unreachable; the caller
 * then falls back to its own in-memory count.
 */
export const sharedLimit = async (
  prefix: string,
  tokens: number,
  windowSeconds: number,
  key: string,
): Promise<boolean | null> => {
  if (!redis) return null;

  const id = `${prefix}:${tokens}:${windowSeconds}`;
  let limiter = limiters.get(id);

  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(tokens, `${windowSeconds} s` as Window),
      prefix,
      analytics: false,
    });

    limiters.set(id, limiter);
  }

  try {
    const result = await limiter.limit(key);

    return result.success;
  } catch {
    return null;
  }
};
