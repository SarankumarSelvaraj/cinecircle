/*************************************************
 * CineCircle
 * apiMessage.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

export const apiMessage = {
  success: "Operation completed successfully",
  somethingWentWrong: "Something went wrong. Please try again later",

  // Auth messages
  invalidCredentials: "Invalid email or password",
  emailAlreadyExists: "Email address is already registered",
  usernameAlreadyExists: "Username is already taken",
  userNotFound: "User not found",
  accountNotActive: "Your account is not active",
  tokenExpired: "Your session has expired. Please log in again",
  tokenInvalid: "Invalid or expired token",
  tokenAuthenticate: "Authentication required. Please log in",
  unauthorized: "You don't have permission to access this resource",

  // User messages
  profileUpdated: "Profile updated successfully",
  passwordChanged: "Password changed successfully",
  invalidPassword: "Current password is incorrect",

  // Movie messages
  movieNotFound: "Movie not found",

  // Review messages
  reviewCreated: "Review published successfully",
  reviewUpdated: "Review updated successfully",
  reviewDeleted: "Review deleted successfully",
  reviewAlreadyExists: "You have already reviewed this movie",
  reviewNotFound: "Review not found",

  // Post messages
  postCreated: "Post created successfully",
  postUpdated: "Post updated successfully",
  postDeleted: "Post deleted successfully",
  postNotFound: "Post not found",

  // Comment messages
  commentCreated: "Comment added successfully",
  commentUpdated: "Comment updated successfully",
  commentDeleted: "Comment deleted successfully",
  commentNotFound: "Comment not found",

  // Like messages
  likeAdded: "Liked successfully",
  likeRemoved: "Like removed successfully",

  // Follow messages
  followSuccess: "Now following user",
  unfollowSuccess: "Unfollowed user",
  cannotFollowSelf: "You cannot follow yourself",
  alreadyFollowing: "You are already following this user",
  notFollowing: "You are not following this user",

  // Watchlist messages
  watchlistAdded: "Added to watchlist",
  watchlistUpdated: "Watchlist updated",
  watchlistRemoved: "Removed from watchlist",
  watchlistItemNotFound: "Watchlist item not found",
  watchlistAlreadyExists: "Movie is already in your watchlist",

  // Notification messages
  notificationMarkedRead: "Notification marked as read",
  allNotificationsRead: "All notifications marked as read",

  // Validation messages
  invalidInput: "Invalid input data",
  requiredField: "This field is required",
  invalidEmail: "Invalid email address",
  invalidId: "Invalid ID format",

  // Rate limit
  rateLimited: "Too many requests. Please try again later",

  // Server errors
  databaseError: "Database operation failed",
  externalApiError: "External service is unavailable",

  // Not found
  404: "The requested resource could not be found",

  // Password reset
  passwordResetSent: "If that email is registered, a reset link has been sent",
  passwordResetSuccess: "Password reset successfully. Please log in with your new password",
  passwordResetTokenInvalid: "Reset link is invalid or has expired",
};
