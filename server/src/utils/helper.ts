/*************************************************
 * CineCircle
 * helper.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Response } from "express";
import httpStatus from "http-status";
import { apiMessage } from "./apiMessage";
import logger from "../config/logger";

export const onSend_CatchResponse = (res: Response, error?: any): void => {
  logger.error(`Catch response: ${error instanceof Error ? error.message : "Unknown error"}`);
  res.status(httpStatus.INTERNAL_SERVER_ERROR).send({
    success: false,
    message: apiMessage.somethingWentWrong,
    data: null,
  });
};

export const onSend_SuccessResponse = (
  res: Response,
  data: any,
  message: string = apiMessage.success,
  meta?: any
): void => {
  const response: any = {
    success: true,
    message,
    data,
  };
  if (meta) {
    response.meta = meta;
  }
  res.status(httpStatus.OK).send(response);
};

export const onSend_ErrorResponse = (
  res: Response,
  statusCode: number,
  message: string
): void => {
  res.status(statusCode).send({
    success: false,
    message,
    data: null,
  });
};

export const onValidate_ObjectId = (id: string): boolean => {
  return /^[0-9a-fA-F]{24}$/.test(id);
};

export const onGenerate_Cursor = (data: any[], field: string = "_id"): string | null => {
  if (!data || data.length === 0) return null;
  const lastItem = data[data.length - 1];
  return lastItem[field]?.toString() || null;
};

export const onParse_PaginationQuery = (query: any) => {
  const page = parseInt(query.page) || 1;
  const limit = Math.min(parseInt(query.limit) || 20, 50);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};
