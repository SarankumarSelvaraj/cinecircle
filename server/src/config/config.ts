/*************************************************
 * CineCircle
 * config.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import Joi from "joi";
import dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(__dirname, "../../.env") });

const schema = Joi.object()
  .keys({
    PORT: Joi.number().default(5000),
    NODE_ENV: Joi.string().valid("development", "production", "test").required(),

    // Database
    MONGODB_URI: Joi.string().required(),
    REDIS_URL: Joi.string().optional(),

    // JWT
    ACCESS_TOKEN_SECRET: Joi.string().required(),
    ACCESS_TOKEN_EXPIRES_IN: Joi.string().default("15m"),
    REFRESH_TOKEN_SECRET: Joi.string().required(),
    REFRESH_TOKEN_EXPIRES_IN: Joi.string().default("7d"),

    // OMDb
    OMDB_API_KEY: Joi.string().allow("").default(""),
    OMDB_BASE_URL: Joi.string().default("https://www.omdbapi.com"),

    // Socket
    SOCKET_DOMAIN: Joi.string().optional(),

    // Groq AI
    GROQ_API_KEY: Joi.string().optional().allow(""),
    GROQ_BASE_URL: Joi.string().default("https://api.groq.com/openai/v1"),
    GROQ_MODEL: Joi.string().default("openai/gpt-oss-20b"),

    // Optional services
    CLOUDINARY_CLOUD_NAME: Joi.string().optional().allow(""),
    CLOUDINARY_API_KEY: Joi.string().optional().allow(""),
    CLOUDINARY_API_SECRET: Joi.string().optional().allow(""),

    // Mail — Resend HTTP API (no SMTP, works on any network)
    RESEND_API_KEY: Joi.string().optional().allow(""),
    MAIL_FROM: Joi.string().optional().allow(""),
    // Dev-only: redirect all outbound emails to this address (Resend sandbox restriction)
    RESEND_DEV_TO: Joi.string().optional().allow(""),
    APP_BASE_URL: Joi.string().default("http://localhost:5000"),
  })
  .unknown();

const { value, error } = schema
  .prefs({ errors: { label: "key" } })
  .validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

export = {
  port: value.PORT,
  env: value.NODE_ENV,

  mongodbConnectionString: value.MONGODB_URI,
  redisUrl: value.REDIS_URL,

  jwt: {
    accessSecret: value.ACCESS_TOKEN_SECRET,
    accessExpiresIn: value.ACCESS_TOKEN_EXPIRES_IN,
    refreshSecret: value.REFRESH_TOKEN_SECRET,
    refreshExpiresIn: value.REFRESH_TOKEN_EXPIRES_IN,
  },

  omdb: {
    apiKey: value.OMDB_API_KEY,
    baseUrl: value.OMDB_BASE_URL,
  },

  socketDomain: value.SOCKET_DOMAIN,

  groq: {
    apiKey: value.GROQ_API_KEY as string | undefined,
    baseUrl: value.GROQ_BASE_URL as string,
    model: value.GROQ_MODEL as string,
  },

  cloudinary: {
    cloudName: value.CLOUDINARY_CLOUD_NAME,
    apiKey: value.CLOUDINARY_API_KEY,
    apiSecret: value.CLOUDINARY_API_SECRET,
  },

  mail: {
    resendApiKey: value.RESEND_API_KEY as string | undefined,
    from: (value.MAIL_FROM || "CineCircle <onboarding@resend.dev>") as string,
    devTo: value.RESEND_DEV_TO as string | undefined,
  },

  appBaseUrl: value.APP_BASE_URL as string,
};
