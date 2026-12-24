import { Redis } from "@upstash/redis";

/**
 * Upstash exposes its REST credentials under two names: the Vercel integration
 * writes KV_REST_API_URL / KV_REST_API_TOKEN, while older setups use
 * UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN. Either pair works.
 */
const firstValue = (...values: Array<string | undefined>): string | undefined =>
  values.map((value) => value?.trim()).find((value) => value && value.length > 0);

const url = firstValue(
  process.env.UPSTASH_REDIS_REST_URL,
  process.env.KV_REST_API_URL,
);

const token = firstValue(
  process.env.UPSTASH_REDIS_REST_TOKEN,
  process.env.KV_REST_API_TOKEN,
);

/**
 * Null when no Redis is configured, so every caller can fall back to memory.
 * Retries stay short on purpose: the limiter runs on every API request, so a
 * dead Redis must cost milliseconds, not seconds, before the in-memory count
 * takes over.
 */
export const redis =
  url && token
    ? new Redis({
        url,
        token,
        retry: {
          retries: 1,
          backoff: (retryCount) => Math.min(50 * 2 ** retryCount, 250),
        },
      })
    : null;
