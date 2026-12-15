/*************************************************
 * CineCircle
 * error.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import httpStatus from "http-status";
import { ApiError } from "../utils/apiError";
import { apiMessage } from "../utils/apiMessage";
import config from "../config/config";
import logger from "../config/logger";

export const onError_Converter = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    const statusCode =
      error.statusCode || error instanceof Error
        ? httpStatus.BAD_REQUEST
        : httpStatus.INTERNAL_SERVER_ERROR;
    const message = error.message || httpStatus[statusCode];
    error = new ApiError(statusCode, message, false, err.stack);
  }

  next(error);
};

export const onError_Handler: ErrorRequestHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let { statusCode, message } = err;

  if (config.env === "production" && !err.isOperational) {
    statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    message = apiMessage.somethingWentWrong;
  }

  res.locals.errorMessage = message;

  const response = {
    success: false,
    message,
    data: null,
    ...(config.env === "development" && { stack: err.stack }),
  };

  if (config.env === "development") {
    logger.error(err);
  }

  res.status(statusCode).send(response);
};
