import { redis as upstashRedis } from "../lib/redis.js";
import { getRedisClient } from "../config/redis.js";

/**
 * Read JSON value from Redis cache (Upstash REST first, then TCP fallback).
 */
export const getCache = async (key) => {
  if (upstashRedis) {
    try {
      const value = await upstashRedis.get(key);
      return value ?? null;
    } catch {
      return null;
    }
  }

  const client = getRedisClient();
  if (!client) return null;

  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Write JSON value to Redis cache with TTL (seconds).
 */
export const setCache = async (key, value, ttlSeconds = 120) => {
  if (upstashRedis) {
    try {
      await upstashRedis.set(key, value, { ex: ttlSeconds });
      return;
    } catch {
      return;
    }
  }

  const client = getRedisClient();
  if (!client) return;

  try {
    await client.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch {
    // Fail open: caching errors must never break API responses
  }
};

/**
 * Delete keys matching a glob pattern using non-blocking SCAN.
 */
export const deleteCacheByPattern = async (pattern) => {
  if (upstashRedis) {
    try {
      let cursor = 0;
      do {
        const [nextCursor, keys] = await upstashRedis.scan(cursor, {
          match: pattern,
          count: 100,
        });
        cursor = Number(nextCursor);
        if (keys.length > 0) {
          await upstashRedis.del(...keys);
        }
      } while (cursor !== 0);
      return;
    } catch {
      return;
    }
  }

  const client = getRedisClient();
  if (!client) return;

  try {
    const keys = [];
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      keys.push(key);
    }
    if (keys.length > 0) {
      await client.del(keys);
    }
  } catch {
    // Fail open
  }
};

/**
 * Invalidate all cached repo lists, recall answers, and optional repo detail for a user.
 */
export const invalidateUserRepoCaches = async (userId, repoId = null) => {
  const tasks = [
    deleteCacheByPattern(`repos:list:${userId}:*`),
    deleteCacheByPattern(`recall:${userId}:*`),
  ];

  if (repoId) {
    if (upstashRedis) {
      tasks.push(
        upstashRedis.del(`repos:detail:${userId}:${repoId}`).catch(() => {})
      );
    } else {
      const client = getRedisClient();
      if (client) {
        tasks.push(
          client.del(`repos:detail:${userId}:${repoId}`).catch(() => {})
        );
      }
    }
  } else {
    tasks.push(deleteCacheByPattern(`repos:detail:${userId}:*`));
  }

  await Promise.all(tasks);
};
