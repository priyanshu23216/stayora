import "dotenv/config";
import Redis from "ioredis";

const redisOptions = {
    maxRetriesPerRequest: 3,
};

export const redis = process.env.REDIS_URL
    ? new Redis(process.env.REDIS_URL, redisOptions)
    : new Redis({
          ...redisOptions,
          host: process.env.REDIS_HOST || "127.0.0.1",
          port: Number(process.env.REDIS_PORT) || 6379,
          ...(process.env.REDIS_PASSWORD ? { password: process.env.REDIS_PASSWORD } : {}),
          ...(process.env.REDIS_TLS === "true" ? { tls: {} } : {}),
      });

redis.on("connect", () => {
    console.log("Connected to Redis successfully!");
});

redis.on("error", (err) => {
    console.error("Redis connection error:", err.message);
});

export default redis;
