/*************************************************
 * CineCircle
 * controller.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Request, Response } from "express";
import httpStatus from "http-status";
import service from "./service";
import { apiMessage } from "../../utils/apiMessage";
import { onSend_CatchResponse, onSend_SuccessResponse, onSend_ErrorResponse } from "../../utils/helper";
import { onGenerate_AuthTokens, onVerify_Token, onRevoke_Tokens, onRefresh_AccessToken } from "../../utils/apiToken";
import { AuthRequest } from "../../utils/apiInterface";
import config from "../../config/config";

/** Cookie name used for the refresh token */
const REFRESH_COOKIE = "cinecircle_refresh";

/** Convert ms string like "7d" or "15m" to milliseconds */
function parseDurationMs(str: string): number {
  const match = str.match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(match[1]);
  const unit = match[2];
  if (unit === "s") return n * 1000;
  if (unit === "m") return n * 60 * 1000;
  if (unit === "h") return n * 60 * 60 * 1000;
  return n * 24 * 60 * 60 * 1000;
}

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: config.env === "production",
    sameSite: config.env === "production" ? "strict" : "lax",
    maxAge: parseDurationMs(config.jwt.refreshExpiresIn),
    path: "/",
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, { path: "/" });
}

/** Normalise the email field: accept "email" or "emailId" from the request body */
function resolveEmail(body: any): string {
  return (body.email ?? body.emailId ?? "").toLowerCase().trim();
}

function sanitiseUser(user: any) {
  const { passwordHash, __v, ...safe } = user;
  return {
    ...safe,
    id: safe._id?.toString(),
    email: safe.emailId,
  };
}

const register = async (req: Request, res: Response) => {
  try {
    const emailId = resolveEmail(req.body);
    if (!emailId) {
      return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Email is required.");
    }

    const existingEmail = await service.getByEmailId(emailId);
    if (existingEmail) {
      return onSend_ErrorResponse(res, httpStatus.CONFLICT, apiMessage.emailAlreadyExists);
    }

    const existingUsername = await service.getByUsername(req.body.username);
    if (existingUsername) {
      return onSend_ErrorResponse(res, httpStatus.CONFLICT, apiMessage.usernameAlreadyExists);
    }

    const user = await service.create({ ...req.body, emailId });
    if (!user) {
      return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, apiMessage.somethingWentWrong);
    }

    const tokens = await onGenerate_AuthTokens(user._id.toString(), user.emailId, user.role);
    setRefreshCookie(res, tokens.refreshToken);

    return onSend_SuccessResponse(
      res,
      { user: sanitiseUser(user), accessToken: tokens.accessToken },
      apiMessage.success
    );
  } catch (error) {
    onSend_CatchResponse(res, error);
  }
};

const login = async (req: Request, res: Response) => {
  try {
    const emailId = resolveEmail(req.body);
    if (!emailId) {
      return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Email is required.");
    }

    const user = await service.getByEmailId(emailId);
    if (!user) {
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.invalidCredentials);
    }

    if (!user.isActive) {
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.accountNotActive);
    }

    const isPasswordValid = await service.verifyPassword(req.body.password, user.passwordHash);
    if (!isPasswordValid) {
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.invalidCredentials);
    }

    const tokens = await onGenerate_AuthTokens(user._id.toString(), user.emailId, user.role);
    setRefreshCookie(res, tokens.refreshToken);

    return onSend_SuccessResponse(
      res,
      { user: sanitiseUser(user), accessToken: tokens.accessToken },
      apiMessage.success
    );
  } catch (error) {
    onSend_CatchResponse(res, error);
  }
};

const me = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
    }

    const user = await service.getById(req.user._id);
    if (!user) {
      return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);
    }

    return onSend_SuccessResponse(res, sanitiseUser(user), apiMessage.success);
  } catch (error) {
    onSend_CatchResponse(res, error);
  }
};

const refresh = async (req: Request, res: Response) => {
  try {
    // Accept token from cookie (preferred) or body (fallback for legacy clients)
    const refreshToken: string | undefined =
      req.cookies?.[REFRESH_COOKIE] ?? req.body?.refreshToken;

    if (!refreshToken) {
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenInvalid);
    }

    const accessToken = await onRefresh_AccessToken(refreshToken);
    if (!accessToken) {
      clearRefreshCookie(res);
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenInvalid);
    }

    return onSend_SuccessResponse(res, { accessToken }, apiMessage.success);
  } catch (error) {
    onSend_CatchResponse(res, error);
  }
};

const logout = async (req: AuthRequest, res: Response) => {
  try {
    if (req.user) {
      await onRevoke_Tokens(req.user.emailId);
    }
    clearRefreshCookie(res);
    return onSend_SuccessResponse(res, null, apiMessage.success);
  } catch (error) {
    onSend_CatchResponse(res, error);
  }
};

const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
    }

    const { currentPassword, newPassword } = req.body;

    const user = await service.getByEmailId(req.user.emailId);
    if (!user) {
      return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);
    }

    const isPasswordValid = await service.verifyPassword(currentPassword, user.passwordHash);
    if (!isPasswordValid) {
      return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, apiMessage.invalidPassword);
    }

    await service.updatePassword(req.user._id, newPassword);
    await onRevoke_Tokens(req.user.emailId);
    clearRefreshCookie(res);

    return onSend_SuccessResponse(res, null, apiMessage.passwordChanged);
  } catch (error) {
    onSend_CatchResponse(res, error);
  }
};

export = {
  register,
  login,
  me,
  refresh,
  logout,
  changePassword,
};
