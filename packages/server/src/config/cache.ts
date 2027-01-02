import { redis } from "./redis.js";

/**
 * A very small read-through cache for answers that are the same for everybody
 * and expensive to compute. The trending list aggregates three tables and the
 * front page waits on it before it can draw a single card, so paying that cost
 * once per few minutes instead of once per visitor is worth a cache.
 *
 * Two layers: Upstash when it is configured, so the answer is shared across
 * serverless instances, and a map in memory, so an instance that has just
 * answered does not go back to Redis either. A Redis failure is never fatal:
 * the request falls through to a fresh read and the memory layer still works.
 */

interface Entry {
  value: unknown;
  expiresAt: number;
}

const MEMORY_LIMIT = 32;

const memory = new Map<string, Entry>();

const readMemory = <T>(key: string): T | null => {
  const entry = memory.get(key);

  if (!entry) return null;

  if (entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }

  return entry.value as T;
};

const writeMemory = (key: string, value: unknown, ttlSeconds: number): void => {
  if (memory.size >= MEMORY_LIMIT && !memory.has(key)) {
    const oldest = memory.keys().next().value;

    if (oldest !== undefined) memory.delete(oldest);
  }

  memory.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
};

/**
 * Returns the cached value for `key`, or runs `load` and keeps its answer for
 * `ttlSeconds`. A rejected load is not cached, so one bad minute does not
 * stick to the next visitor.
 */
export const cached = async <T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> => {
  const fromMemory = readMemory<T>(key);

  if (fromMemory !== null) return fromMemory;

  if (redis) {
    try {
      const stored = await redis.get<T>(key);

      if (stored !== null && stored !== undefined) {
        writeMemory(key, stored, ttlSeconds);
        return stored;
      }
    } catch (error) {
      // A cache miss is cheaper than a slow request; carry on and load it.
      console.error("Cache read failed:", error);
    }
  }

  const value = await load();

  writeMemory(key, value, ttlSeconds);

  if (redis) {
    try {
      await redis.set(key, value, { ex: ttlSeconds });
    } catch (error) {
      console.error("Cache write failed:", error);
    }
  }

  return value;
};
