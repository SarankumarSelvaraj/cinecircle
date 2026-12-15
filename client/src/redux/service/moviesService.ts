/*************************************************
 * CineCircle
 * moviesService.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { baseApi } from "../baseApi";

export interface ApiMovie {
  providerMovieId: number;
  title: string;
  year?: number | null;
  releaseDate?: string;
  originalLanguage?: string;
  genreIds?: number[];
  providerRating?: number | null;
  providerVoteCount?: number;
  overview?: string;
  posterPath?: string | null;
  runtime?: number | null;
  director?: { name?: string } | null;
}

export interface MoviesResponse {
  success: boolean;
  data: ApiMovie[];
}

export interface MovieResponse {
  success: boolean;
  data: ApiMovie;
}

export const moviesService = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    searchMovies: builder.query<MoviesResponse, string>({
      query: (q) => `/movies/search?q=${encodeURIComponent(q)}`,
      providesTags: ["Movie"],
    }),

    getTrendingMovies: builder.query<MoviesResponse, void>({
      query: () => "/movies/trending",
      providesTags: ["Movie"],
    }),

    getPopularMovies: builder.query<MoviesResponse, void>({
      query: () => "/movies/popular",
      providesTags: ["Movie"],
    }),

    getMovieByProviderId: builder.query<MovieResponse, number>({
      query: (providerId) => `/movies/provider/${providerId}`,
      providesTags: (_result, _error, providerId) => [{ type: "Movie", id: providerId }],
    }),

    getMovieReviews: builder.query<any, string>({
      query: (movieId) => `/movies/${movieId}/reviews`,
      providesTags: (_result, _error, movieId) => [{ type: "Review", id: movieId }],
    }),

    getSimilarMovies: builder.query<MoviesResponse, string>({
      query: (movieId) => `/movies/${movieId}/similar`,
      providesTags: ["Movie"],
    }),
  }),
});

export const {
  useSearchMoviesQuery,
  useLazySearchMoviesQuery,
  useGetTrendingMoviesQuery,
  useGetPopularMoviesQuery,
  useGetMovieByProviderIdQuery,
  useLazyGetMovieByProviderIdQuery,
  useGetMovieReviewsQuery,
  useGetSimilarMoviesQuery,
} = moviesService;
