/*************************************************
 * CineCircle
 * cache.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Request, Response, NextFunction } from "express";
import redisClient from "../config/redisClient";
import logger from "../config/logger";

export const redisCacheMiddleware = () => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== "GET" || !redisClient.isOpen) {
      return next();
    }

    const cacheKey = `cache:${req.originalUrl}`;

    try {
      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        logger.debug(`Cache hit: ${cacheKey}`);
        return res.status(200).send(JSON.parse(cachedData));
      }

      logger.debug(`Cache miss: ${cacheKey}`);
      next();
    } catch (error) {
      logger.error(`Cache middleware error: ${error instanceof Error ? error.message : "Unknown"}`);
      next();
    }
  };
};

export const setCacheData = async (
  key: string,
  data: any,
  ttl: number = 300
): Promise<void> => {
  try {
    if (redisClient.isOpen) {
      await redisClient.set(key, JSON.stringify(data), { EX: ttl });
    }
  } catch (error) {
    logger.error(`Set cache error: ${error instanceof Error ? error.message : "Unknown"}`);
  }
};

export const invalidateCache = async (pattern: string): Promise<void> => {
  try {
    if (redisClient.isOpen) {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
        logger.info(`Cache invalidated: ${pattern}`);
      }
    }
  } catch (error) {
    logger.error(`Cache invalidation error: ${error instanceof Error ? error.message : "Unknown"}`);
  }
};
