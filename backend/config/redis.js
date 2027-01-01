import { createClient } from "redis";

let redisClient = null;
let isRedisReady = false;

export const connectRedis = async () => {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.warn("Redis caching disabled: REDIS_URL is not configured.");
    return null;
  }

  try {
    redisClient = createClient({ url: redisUrl });

    redisClient.on("ready", () => {
      isRedisReady = true;
      console.log("Redis Connected");
    });

    redisClient.on("error", (err) => {
      isRedisReady = false;
      console.warn("Redis error (falling back to DB):", err.message);
    });

    redisClient.on("end", () => {
      isRedisReady = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (err) {
    isRedisReady = false;
    console.warn("Redis connection failed (falling back to DB):", err.message);
    return null;
  }
};

export const getRedisClient = () => (isRedisReady ? redisClient : null);
