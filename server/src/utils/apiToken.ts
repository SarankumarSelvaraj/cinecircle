/*************************************************
 * CineCircle
 * apiToken.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import jwt from "jsonwebtoken";
import config from "../config/config";
import redisClient from "../config/redisClient";
import { TOKEN_PREFIX } from "./constant";
import { TokenPayload, AuthTokens } from "./apiInterface";
import logger from "../config/logger";

export const onGenerate_AuthTokens = async (
  userId: string,
  emailId: string,
  role: string
): Promise<AuthTokens> => {
  const payload: TokenPayload = { userId, emailId, role };

  const accessToken = jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });

  const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });

  // Store tokens in Redis if available
  try {
    if (redisClient.isOpen) {
      const accessKey = TOKEN_PREFIX.ACCESS + emailId;
      const refreshKey = TOKEN_PREFIX.REFRESH + emailId;

      await redisClient.set(accessKey, accessToken, {
        EX: 60 * 60, // 1 hour
      });

      await redisClient.set(refreshKey, refreshToken, {
        EX: 7 * 24 * 60 * 60, // 7 days
      });
    }
  } catch (error) {
    logger.error(`Redis token storage error: ${error instanceof Error ? error.message : "Unknown"}`);
  }

  return { accessToken, refreshToken };
};

export const onVerify_Token = async (
  token: string,
  type: "access" | "refresh" = "access"
): Promise<TokenPayload | null> => {
  try {
    const secret = type === "access" ? config.jwt.accessSecret : config.jwt.refreshSecret;
    const decoded = jwt.verify(token, secret) as TokenPayload;

    // Verify token exists in Redis if available
    if (redisClient.isOpen) {
      const prefix = type === "access" ? TOKEN_PREFIX.ACCESS : TOKEN_PREFIX.REFRESH;
      const key = prefix + decoded.emailId;
      const storedToken = await redisClient.get(key);

      if (!storedToken || storedToken !== token) {
        logger.warn(`Token mismatch in Redis for ${decoded.emailId}`);
        return null;
      }
    }

    return decoded;
  } catch (error) {
    logger.error(`Token verification error: ${error instanceof Error ? error.message : "Unknown"}`);
    return null;
  }
};

export const onRevoke_Tokens = async (emailId: string): Promise<void> => {
  try {
    if (redisClient.isOpen) {
      const accessKey = TOKEN_PREFIX.ACCESS + emailId;
      const refreshKey = TOKEN_PREFIX.REFRESH + emailId;

      await redisClient.del(accessKey);
      await redisClient.del(refreshKey);

      logger.info(`Tokens revoked for ${emailId}`);
    }
  } catch (error) {
    logger.error(`Token revocation error: ${error instanceof Error ? error.message : "Unknown"}`);
  }
};

export const onRefresh_AccessToken = async (refreshToken: string): Promise<string | null> => {
  const decoded = await onVerify_Token(refreshToken, "refresh");
  if (!decoded) return null;

  const accessToken = jwt.sign(
    { userId: decoded.userId, emailId: decoded.emailId, role: decoded.role },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiresIn }
  );

  // Update access token in Redis
  try {
    if (redisClient.isOpen) {
      const accessKey = TOKEN_PREFIX.ACCESS + decoded.emailId;
      await redisClient.set(accessKey, accessToken, { EX: 60 * 60 });
    }
  } catch (error) {
    logger.error(`Redis access token update error: ${error instanceof Error ? error.message : "Unknown"}`);
  }

  return accessToken;
};
