import { Redis } from "@upstash/redis";

const hasUpstashEnv =
  Boolean(process.env.UPSTASH_REDIS_REST_URL) &&
  Boolean(process.env.UPSTASH_REDIS_REST_TOKEN);

export const redis = hasUpstashEnv ? Redis.fromEnv() : null;
