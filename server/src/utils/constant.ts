/*************************************************
 * CineCircle
 * constant.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

export enum SERVER_TYPE {
  DEVELOPMENT = "development",
  PRODUCTION = "production",
  TEST = "test",
}

export enum ROLE {
  ADMIN = "ADMIN",
  USER = "USER",
}

export enum MEETING_STATUS {
  WANT_TO_WATCH = "WANT_TO_WATCH",
  WATCHED = "WATCHED",
}

export enum POST_VISIBILITY {
  PUBLIC = "PUBLIC",
  FOLLOWERS = "FOLLOWERS",
  PRIVATE = "PRIVATE",
}

export enum NOTIFICATION_TYPE {
  FOLLOW = "FOLLOW",
  LIKE = "LIKE",
  COMMENT = "COMMENT",
  REPOST = "REPOST",
  MENTION = "MENTION",
}

export enum TARGET_TYPE {
  POST = "POST",
  REVIEW = "REVIEW",
  COMMENT = "COMMENT",
}

export const TOKEN_PREFIX = {
  ACCESS: "AccessToken_User_",
  REFRESH: "RefreshToken_User_",
};

export const CACHE_TTL = {
  SHORT: 300, // 5 minutes
  MEDIUM: 1800, // 30 minutes
  LONG: 3600, // 1 hour
  DAY: 86400, // 24 hours
};
