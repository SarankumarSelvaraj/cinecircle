/*************************************************
 * CineCircle
 * mongoClient.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";
import config from "./config";
import logger from "./logger";

export const onConnect_MongoDB = async (): Promise<void> => {
  try {
    await mongoose.connect(config.mongodbConnectionString, {
      serverSelectionTimeoutMS: 10000,
    });
    logger.info("MongoDB connected successfully");
  } catch (error) {
    logger.error(`MongoDB connection failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    throw error;
  }
};

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB disconnected");
});

mongoose.connection.on("error", (error) => {
  logger.error(`MongoDB connection error: ${error.message}`);
});

export default mongoose;
