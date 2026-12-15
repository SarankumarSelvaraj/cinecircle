/*************************************************
 * CineCircle
 * validate.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Request, Response, NextFunction } from "express";
import Joi from "joi";
import httpStatus from "http-status";
import { apiMessage } from "../utils/apiMessage";

export const validateSchema = (schema: {
  params?: Joi.Schema;
  query?: Joi.Schema;
  body?: Joi.Schema;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: string[] = [];

    // Validate params
    if (schema.params) {
      const { error, value } = schema.params.validate(req.params);
      if (error) {
        errors.push(
          ...error.details.map((detail) => detail.message.replace(/"/g, ""))
        );
      } else {
        req.params = value;
      }
    }

    // Validate query
    if (schema.query) {
      const { error, value } = schema.query.validate(req.query);
      if (error) {
        errors.push(
          ...error.details.map((detail) => detail.message.replace(/"/g, ""))
        );
      } else {
        req.query = value;
      }
    }

    // Validate body
    if (schema.body) {
      const { error, value } = schema.body.validate(req.body);
      if (error) {
        errors.push(
          ...error.details.map((detail) => detail.message.replace(/"/g, ""))
        );
      } else {
        req.body = value;
      }
    }

    if (errors.length > 0) {
      return res.status(httpStatus.BAD_REQUEST).send({
        success: false,
        message: errors.join(", "),
        data: null,
      });
    }

    next();
  };
};
