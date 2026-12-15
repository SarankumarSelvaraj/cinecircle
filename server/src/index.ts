/*************************************************
 * CineCircle
 * index.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { createServer } from "http";
import { app } from "./app";
import config from "./config/config";
import logger from "./config/logger";
import { onConnect_MongoDB } from "./config/mongoClient";
import { onConnect_Redis } from "./config/redisClient";
import { initWebSocket } from "./config/webSocketClient";

// Import all models to register schemas
import "./model/UserModel";
import "./model/RefreshSessionModel";
import "./model/ReviewModel";
import "./model/WatchlistModel";
import "./model/FollowModel";
import "./model/PostModel";
import "./model/CommentModel";
import "./model/LikeModel";
import "./model/NotificationModel";

const onInitiate_Model = () => {
  logger.info("All models registered");
};

async function start() {
  try {
    // Connect to MongoDB
    await onConnect_MongoDB();

    // Register models
    onInitiate_Model();

    // Connect to Redis (optional, non-blocking)
    await onConnect_Redis();

    // Create HTTP server
    const server = createServer(app);

    // Initialize WebSocket server
    initWebSocket(server);

    // Start listening
    server.listen(config.port, () => {
      logger.info(`CineCircle API listening on port ${config.port}`);
      logger.info(`Environment: ${config.env}`);
    });

    // Graceful shutdown handlers
    const shutdown = async () => {
      logger.info("Shutting down gracefully...");
      server.close(() => {
        logger.info("HTTP server closed");
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    logger.error(
      `CineCircle API failed to start: ${error instanceof Error ? error.message : "Unknown error"
      }`
    );
    process.exit(1);
  }
}

void start();
