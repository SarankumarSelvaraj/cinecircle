/*************************************************
 * CineCircle
 * route.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express from "express";
import schema from "./schema";
import controller from "./controller";
import { END_POINT } from "../../utils/apiURL";
import { validateSchema, auth } from "../../middlewares";

const route = express.Router();

// Public routes
route.post(END_POINT.auth.register, validateSchema(schema.register), controller.register);
route.post(END_POINT.auth.login, validateSchema(schema.login), controller.login);
route.post(END_POINT.auth.refresh, validateSchema(schema.refresh), controller.refresh);
route.post(END_POINT.auth.forgotPassword, validateSchema(schema.forgotPassword), controller.forgotPassword);
route.post(END_POINT.auth.resetPassword, validateSchema(schema.resetPassword), controller.resetPassword);

// Protected routes
route.get(END_POINT.auth.me, auth(), controller.me);
route.post(END_POINT.auth.logout, auth(), controller.logout);
route.post(END_POINT.auth.changePassword, auth(), validateSchema(schema.changePassword), controller.changePassword);

export default route;
