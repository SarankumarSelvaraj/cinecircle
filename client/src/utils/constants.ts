/*************************************************
 * CineCircle
 * constants.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

export const WATCHLIST_STATUS = {
  wantToWatch: "WANT_TO_WATCH",
  watched: "WATCHED",
} as const;

export const USER_ROLE = {
  user: "USER",
  admin: "ADMIN",
} as const;

export const PROFILE_VISIBILITY = {
  public: "PUBLIC",
  private: "PRIVATE",
} as const;

export const POST_VISIBILITY = {
  public: "PUBLIC",
  followers: "FOLLOWERS",
} as const;

export const NOTIFICATION_TYPE = {
  follow: "FOLLOW",
  like: "LIKE",
  comment: "COMMENT",
  repost: "REPOST",
} as const;

export const ENTITY_TYPE = {
  user: "USER",
  post: "POST",
  review: "REVIEW",
} as const;

export const RATING_MIN = 0.5;
export const RATING_MAX = 5.0;
export const RATING_STEP = 0.5;

export const PAGINATION = {
  defaultLimit: 20,
  maxLimit: 50,
} as const;

export type WatchlistStatus = typeof WATCHLIST_STATUS[keyof typeof WATCHLIST_STATUS];
export type UserRole = typeof USER_ROLE[keyof typeof USER_ROLE];
export type ProfileVisibility = typeof PROFILE_VISIBILITY[keyof typeof PROFILE_VISIBILITY];
export type PostVisibility = typeof POST_VISIBILITY[keyof typeof POST_VISIBILITY];
export type NotificationType = typeof NOTIFICATION_TYPE[keyof typeof NOTIFICATION_TYPE];
export type EntityType = typeof ENTITY_TYPE[keyof typeof ENTITY_TYPE];
