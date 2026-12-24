/*************************************************
 * CineCircle
 * apiURL.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

export const END_POINT = {
  // Auth
  auth: {
    register: "/register",
    login: "/login",
    logout: "/logout",
    refresh: "/refresh",
    me: "/me",
    changePassword: "/change-password",
    forgotPassword: "/forgot-password",
    resetPassword: "/reset-password",
  },

  // Users
  users: {
    getByUsername: "/:username",
    update: "/me",
    search: "/search",
    followers: "/:username/followers",
    following: "/:username/following",
    follow: "/:userId/follow",
    unfollow: "/:userId/follow",
  },

  // Movies
  movies: {
    search: "/search",
    trending: "/trending",
    popular: "/popular",
    getById: "/:movieId",
    reviews: "/:movieId/reviews",
    similar: "/:movieId/similar",
  },

  // Reviews
  reviews: {
    create: "/",
    getById: "/:reviewId",
    update: "/:reviewId",
    delete: "/:reviewId",
    userReviews: "/user/:username",
    like: "/:reviewId/like",
    unlike: "/:reviewId/like",
  },

  // Posts
  posts: {
    create: "/",
    getById: "/:postId",
    update: "/:postId",
    delete: "/:postId",
    feed: "/feed",
    like: "/:postId/like",
    unlike: "/:postId/like",
  },

  // Comments
  comments: {
    create: "/:postId/comments",
    getByPost: "/:postId/comments",
    update: "/:commentId",
    delete: "/:commentId",
  },

  // Watchlist
  watchlist: {
    get: "/",
    add: "/",
    update: "/:itemId",
    remove: "/:itemId",
  },

  // Notifications
  notifications: {
    get: "/",
    markRead: "/:notificationId/read",
    markAllRead: "/read-all",
  },
};

export const IGNORED_TOKEN_END_POINT = [
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/v1/auth/refresh",
  "/api/v1/auth/forgot-password",
  "/api/v1/auth/reset-password",
  "/health",
  "/api/v1/openapi.json",
];
