import { getRedisClient } from "../config/redis.js";

/**
 * Read JSON value from Redis cache; returns null on miss or if Redis is unavailable.
 */
export const getCache = async (key) => {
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
    const client = getRedisClient();
    if (client) {
      tasks.push(client.del(`repos:detail:${userId}:${repoId}`).catch(() => {}));
    }
  } else {
    tasks.push(deleteCacheByPattern(`repos:detail:${userId}:*`));
  }

  await Promise.all(tasks);
};
