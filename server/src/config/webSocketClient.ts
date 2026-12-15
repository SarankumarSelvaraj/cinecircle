/*************************************************
 * CineCircle
 * webSocketClient.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Server as HTTPServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import url from "url";
import logger from "./logger";

// Map of userId -> WebSocket connection
const userSockets = new Map<string, WebSocket>();

export const initWebSocket = (server: HTTPServer): void => {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws: WebSocket, req) => {
    const query = url.parse(req.url || "", true).query;
    const userId = query.userId as string;

    if (userId) {
      userSockets.set(userId, ws);
      logger.info(`WebSocket connection established for user: ${userId}`);

      ws.on("message", (message) => {
        try {
          const data = JSON.parse(message.toString());
          logger.debug(`Message from ${userId}:`, data);
        } catch (error) {
          logger.error(`Invalid WebSocket message from ${userId}`);
        }
      });

      ws.on("close", () => {
        userSockets.delete(userId);
        logger.info(`WebSocket connection closed for user: ${userId}`);
      });

      ws.on("error", (error) => {
        logger.error(`WebSocket error for user ${userId}: ${error.message}`);
      });
    } else {
      logger.warn("WebSocket connection without userId");
      ws.close();
    }
  });

  logger.info("WebSocket server initialized");
};

export const sendToUser = (userId: string, payload: object): void => {
  const ws = userSockets.get(userId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(
      JSON.stringify({
        ...payload,
        timestamp: new Date().toISOString(),
      })
    );
  }
};

export const broadcastToUsers = (userIds: string[], payload: object): void => {
  userIds.forEach((userId) => sendToUser(userId, payload));
};

export const getConnectedUsers = (): string[] => {
  return Array.from(userSockets.keys());
};

export { userSockets };
