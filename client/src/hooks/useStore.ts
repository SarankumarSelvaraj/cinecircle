/*************************************************
 * CineCircle
 * useStore.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { createContext, useContext } from "react";
import { IMovie, IReview, IPost, IComment, IProfile, IUser } from "../entities";

export type StoreContextValue = {
  watchlist: Record<string, "want" | "watched">;
  reviews: IReview[];
  posts: IPost[];
  postComments: Record<string, IComment[]>;
  catalogMovies: IMovie[];
  following: string[];
  profile: IProfile;
  authUser: IUser | null;
  toast: (message: string) => void;
  /** Look up a movie by its id from the combined catalog. Returns undefined if not yet loaded. */
  findMovie: (id: string) => IMovie | undefined;
  /** Merge additional movies into the catalog (called by pages after their own fetches). */
  addMoviesToCatalog: (movies: IMovie[]) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (displayName: string, username: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  toggleWatchlist: (movieId: string, movie?: IMovie) => void;
  setWatched: (movieId: string, status: "want" | "watched", movie?: IMovie) => void;
  addReview: (review: Omit<IReview, "_id" | "id" | "user" | "handle" | "avatar" | "createdAt" | "updatedAt">) => void;
  editReview: (reviewId: string, data: Pick<IReview, "rating" | "title" | "body" | "spoiler">) => void;
  deleteReview: (reviewId: string) => void;
  toggleFollow: (handle: string) => void;
  toggleLike: (postId: string) => void;
  addPost: (text: string, movieId?: string) => void;
  editPost: (postId: string, text: string) => void;
  deletePost: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  editComment: (postId: string, commentId: string, text: string) => void;
  deleteComment: (postId: string, commentId: string) => void;
  loadComments: (postId: string) => Promise<void>;
  saveProfile: (next: IProfile) => void;
};

export const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("CineCircle StoreContext is not available");
  return value;
}
