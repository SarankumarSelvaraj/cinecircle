import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "./config";
import { ApiError } from "./http";

declare global {
  namespace Express { interface Request { auth?: { userId: string } } }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) return next(new ApiError(401, "UNAUTHORIZED", "Sign in to continue."));
  try {
    const payload = jwt.verify(header.slice(7), config.accessTokenSecret) as jwt.JwtPayload;
    if (typeof payload.sub !== "string") throw new Error("Missing subject");
    req.auth = { userId: payload.sub };
    next();
  } catch { next(new ApiError(401, "UNAUTHORIZED", "Your session has expired. Sign in again.")); }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) return next();
  try {
    const payload = jwt.verify(header.slice(7), config.accessTokenSecret) as jwt.JwtPayload;
    if (typeof payload.sub === "string") req.auth = { userId: payload.sub };
  } catch { /* public routes can continue when an optional token is stale */ }
  next();
}
