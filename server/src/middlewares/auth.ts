/*************************************************
 * CineCircle
 * auth.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Response, NextFunction } from "express";
import httpStatus from "http-status";
import { onVerify_Token } from "../utils/apiToken";
import { apiMessage } from "../utils/apiMessage";
import { AuthRequest } from "../utils/apiInterface";
import UserModel from "../model/UserModel";
import logger from "../config/logger";

export const auth = () => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(httpStatus.UNAUTHORIZED).send({
          success: false,
          message: apiMessage.tokenAuthenticate,
          data: null,
        });
      }

      const token = authHeader.substring(7);
      const decoded = await onVerify_Token(token, "access");

      if (!decoded) {
        return res.status(httpStatus.UNAUTHORIZED).send({
          success: false,
          message: apiMessage.tokenInvalid,
          data: null,
        });
      }

      // Verify user still exists and is active
      const user = await UserModel.findById(decoded.userId).select("emailId username role isActive");

      if (!user || !user.isActive) {
        return res.status(httpStatus.UNAUTHORIZED).send({
          success: false,
          message: apiMessage.accountNotActive,
          data: null,
        });
      }

      req.user = {
        _id: user._id.toString(),
        emailId: user.emailId,
        username: user.username,
        role: user.role,
      };

      next();
    } catch (error) {
      logger.error(`Auth middleware error: ${error instanceof Error ? error.message : "Unknown"}`);
      return res.status(httpStatus.UNAUTHORIZED).send({
        success: false,
        message: apiMessage.tokenAuthenticate,
        data: null,
      });
    }
  };
};

export const optionalAuth = () => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.substring(7);
        const decoded = await onVerify_Token(token, "access");

        if (decoded) {
          const user = await UserModel.findById(decoded.userId).select("emailId username role isActive");

          if (user && user.isActive) {
            req.user = {
              _id: user._id.toString(),
              emailId: user.emailId,
              username: user.username,
              role: user.role,
            };
          }
        }
      }

      next();
    } catch (error) {
      logger.error(`Optional auth middleware error: ${error instanceof Error ? error.message : "Unknown"}`);
      next();
    }
  };
};
