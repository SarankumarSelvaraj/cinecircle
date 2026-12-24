/*************************************************
 * CineCircle
 * schema.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import Joi from "joi";

const register = {
  body: Joi.object().keys({
    username: Joi.string().min(3).max(24).lowercase().required(),
    displayName: Joi.string().min(1).max(50).required(),
    // Accept either "email" (client) or "emailId" (legacy) — normalised in controller
    email: Joi.string().email().optional(),
    emailId: Joi.string().email().optional(),
    password: Joi.string().min(8).max(128).required(),
    favoriteGenres: Joi.array().items(Joi.number()).optional(),
    preferredLanguages: Joi.array().items(Joi.string()).optional(),
  }),
};

const login = {
  body: Joi.object().keys({
    email: Joi.string().email().optional(),
    emailId: Joi.string().email().optional(),
    password: Joi.string().required(),
  }),
};

const refresh = {
  // refresh token may come from cookie (no body required)
  body: Joi.object().keys({
    refreshToken: Joi.string().optional(),
  }),
};

const changePassword = {
  body: Joi.object().keys({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).max(128).required(),
  }),
};

const forgotPassword = {
  body: Joi.object().keys({
    email: Joi.string().email().optional(),
    emailId: Joi.string().email().optional(),
  }),
};

const resetPassword = {
  body: Joi.object().keys({
    token: Joi.string().required(),
    newPassword: Joi.string().min(8).max(128).required(),
  }),
};

export = {
  register,
  login,
  refresh,
  changePassword,
  forgotPassword,
  resetPassword,
};
