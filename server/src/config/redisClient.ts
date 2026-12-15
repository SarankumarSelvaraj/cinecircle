/*************************************************
 * CineCircle
 * redisClient.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { createClient } from "redis";
import config from "./config";
import logger from "./logger";

const redisClient = config.redisUrl
  ? createClient({ url: config.redisUrl })
  : createClient();

redisClient.on("connect", () => {
  logger.info("Redis connected successfully");
});

redisClient.on("error", (error) => {
  logger.error(`Redis connection error: ${error.message}`);
});

redisClient.on("ready", () => {
  logger.info("Redis client ready");
});

export const onConnect_Redis = async (): Promise<void> => {
  if (config.redisUrl || config.env !== "production") {
    try {
      await redisClient.connect();
    } catch (error) {
      logger.error(`Redis connection failed: ${error instanceof Error ? error.message : "Unknown error"}`);
      logger.warn("Continuing without Redis cache");
    }
  } else {
    logger.info("Redis not configured, skipping connection");
  }
};

export default redisClient;
