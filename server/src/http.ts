import { NextFunction, Request, Response } from "express";
import Joi from "joi";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function asyncRoute(handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => { void handler(req, res, next).catch(next); };
}

export function validate(schema: Joi.ObjectSchema, source: "body" | "query" | "params" = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const { value, error } = schema.validate(req[source], { abortEarly: false, stripUnknown: true, convert: true });
    if (error) return next(new ApiError(400, "VALIDATION_ERROR", error.details.map((item) => item.message).join("; ")));
    (req as Request & { validated?: Record<string, unknown> }).validated = value as Record<string, unknown>;
    Object.defineProperty(req, source, { configurable: true, enumerable: true, writable: true, value });
    next();
  };
}

export const success = (res: Response, data: unknown, status = 200, meta?: unknown) => res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
