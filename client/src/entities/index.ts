/*************************************************
 * CineCircle
 * index.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { WatchlistStatus, UserRole, ProfileVisibility, PostVisibility } from "../utils/constants";

export interface IUser {
  _id: string;
  id: string;
  username: string;
  displayName: string;
  email: string;
  bio: string;
  avatarUrl: string;
  favoriteGenres: number[];
  preferredLanguages: string[];
  role: UserRole;
  profileVisibility: ProfileVisibility;
  createdAt: string;
  updatedAt: string;
}

export interface IMovie {
  _id?: string;
  id: string;
  /** Numeric ID for TMDB, IMDb string (e.g. "tt0111161") for OMDB */
  tmdbId?: number;
  providerMovieId: string | number;
  provider: "TMDB" | "OMDB";
  title: string;
  originalTitle?: string;
  overview?: string;
  posterPath?: string | null;
  backdropPath?: string | null;
  releaseDate?: string;
  year?: number;
  originalLanguage?: string;
  language: string;
  /** TMDB-style numeric genre IDs; empty array for OMDB */
  genreIds: number[];
  genres: string[];
  runtime?: number | null;
  runtimeDisplay?: string;
  director?: string;
  /** TMDB vote average (0–10 scale) */
  providerRating?: number | null;
  /** OMDB IMDb rating (0–10 scale) */
  imdbRating?: number | null;
  rating: number;
  providerVoteCount?: number;
  votes: string;
  poster: string;
  accent: string;
  accent2: string;
}

export interface IReview {
  _id: string;
  id: string;
  userId: IUser | { username: string; displayName: string; avatarUrl?: string };
  movieId: string;
  providerMovieId: number;
  rating: number;
  title?: string;
  body: string;
  containsSpoilers: boolean;
  createdAt: string;
  updatedAt: string;
  user: string;
  handle: string;
  avatar: string;
  spoiler: boolean;
}

export interface IPost {
  _id: string;
  id: string;
  authorId: string;
  author: { username: string; displayName: string; avatarUrl?: string };
  text: string;
  movieId?: string;
  providerMovieId?: number;
  reviewId?: string;
  visibility: PostVisibility;
  likes: number;
  liked: boolean;
  comments: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  user: string;
  handle: string;
  avatar: string;
  time: string;
}

export interface IComment {
  _id: string;
  id: string;
  postId: string;
  authorId: string;
  author?: { username: string; displayName: string; avatarUrl?: string };
  parentCommentId?: string;
  body: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  user: string;
  handle: string;
  avatar: string;
}

export interface IWatchlistItem {
  _id: string;
  id: string;
  userId: string;
  movieId: string;
  providerMovieId: number;
  status: WatchlistStatus;
  addedAt: string;
  watchedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IFollow {
  _id: string;
  id: string;
  followerId: string;
  followingId: string;
  createdAt: string;
}

export interface INotification {
  _id: string;
  id: string;
  recipientId: string;
  actorId: string;
  actor?: { username: string; displayName: string; avatarUrl?: string };
  type: string;
  entityType: string;
  entityId: string;
  readAt?: string;
  createdAt: string;
}

export interface IPerson {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  bio: string;
  followers: number;
  following: number;
}

export interface IProfile {
  name: string;
  handle: string;
  bio: string;
  avatar: string;
  favoriteGenres: string[];
  languages: string[];
}
