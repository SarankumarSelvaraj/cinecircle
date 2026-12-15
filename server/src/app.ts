/*************************************************
 * CineCircle
 * app.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import config from "./config/config";
import { ApiError } from "./utils/apiError";
import { apiMessage } from "./utils/apiMessage";
import { redisCacheMiddleware, onError_Converter, onError_Handler } from "./middlewares";

// Import routes
import routerAuth from "./routes/auth/route";
import routerUsers from "./routes/users/route";
import routerMovies from "./routes/movies/route";
import routerReviews from "./routes/reviews/route";
import routerPosts from "./routes/posts/route";
import routerComments from "./routes/comments/route";
import routerWatchlist from "./routes/watchlist/route";
import routerNotifications from "./routes/notifications/route";

export const app = express();

// Security middleware
app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      const allowedOrigins = config.clientOrigin.split(",").map((o: string) => o.trim());
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(
        new ApiError(403, apiMessage.unauthorized, true)
      );
    },
  })
);
app.options("*", cors());

// Body parsing middleware
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use(compression());

// Cache middleware
app.use(redisCacheMiddleware());

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).send({
    success: true,
    message: "CineCircle API is running",
    data: { status: "ok", service: "cinecircle-api" },
  });
});

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: apiMessage.rateLimited,
    data: null,
  },
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 90,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: apiMessage.rateLimited,
    data: null,
  },
});

// API routes
app.use("/api/v1/auth", authLimiter, routerAuth);
app.use("/api/v1/users", writeLimiter, routerUsers);
app.use("/api/v1/movies", routerMovies);
app.use("/api/v1/reviews", writeLimiter, routerReviews);
app.use("/api/v1/posts", writeLimiter, routerPosts);
// /feed/following is handled inside routerPosts
app.use("/api/v1/feed", writeLimiter, routerPosts);
// Dedicated comments router for PATCH/DELETE /comments/:commentId
app.use("/api/v1/comments", writeLimiter, routerComments);
app.use("/api/v1/watchlist", writeLimiter, routerWatchlist);
app.use("/api/v1/notifications", routerNotifications);

// 404 handler
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new ApiError(404, apiMessage[404]));
});

// Error handling middleware
app.use(onError_Converter);
app.use(onError_Handler);

export default app;
