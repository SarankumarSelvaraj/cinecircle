import { Router } from "express";
import axios, { AxiosError } from "axios";
import Joi from "joi";
import { config } from "../config";
import { optionalAuth } from "../auth";
import { ApiError, asyncRoute, success, validate } from "../http";

export const moviesRouter = Router();
const listQuery = Joi.object({ page: Joi.number().integer().min(1).max(500).default(1), language: Joi.string().length(2).default("en"), region: Joi.string().length(2).optional() });
const searchQuery = listQuery.keys({ q: Joi.string().trim().min(1).max(100).required() });
const movieParams = Joi.object({ providerMovieId: Joi.number().integer().positive().required() });

async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}) {
  if (!config.tmdbApiKey) throw new ApiError(503, "UPSTREAM_PROVIDER_ERROR", "Movie search is unavailable until a TMDB API key is configured.");
  try {
    const response = await axios.get<T>(`${config.tmdbBaseUrl}${path}`, {
      params: { api_key: config.tmdbApiKey, ...params },
      timeout: 8000,
      headers: { Accept: "application/json" },
    });
    return response.data;
  } catch (error) {
    const status = (error as AxiosError).response?.status;
    throw new ApiError(status === 404 ? 404 : 502, status === 404 ? "NOT_FOUND" : "UPSTREAM_PROVIDER_ERROR", "The movie catalogue could not respond. Please try again shortly.");
  }
}

type TmdbMovie = {
  id: number; title?: string; original_title?: string; overview?: string; poster_path?: string | null; backdrop_path?: string | null;
  release_date?: string; original_language?: string; genre_ids?: number[]; genres?: Array<{ id: number; name: string }>;
  runtime?: number | null; vote_average?: number; vote_count?: number; popularity?: number;
};
type TmdbList = { page: number; total_pages: number; total_results: number; results: TmdbMovie[] };
const normalize = (movie: TmdbMovie) => ({
  provider: "TMDB", providerMovieId: movie.id, title: movie.title ?? "Untitled", originalTitle: movie.original_title ?? "",
  overview: movie.overview ?? "", posterPath: movie.poster_path ?? null, backdropPath: movie.backdrop_path ?? null,
  releaseDate: movie.release_date ?? "", year: movie.release_date ? Number(movie.release_date.slice(0, 4)) || null : null,
  originalLanguage: movie.original_language ?? "", genreIds: movie.genre_ids ?? movie.genres?.map((genre) => genre.id) ?? [],
  runtime: movie.runtime ?? null, providerRating: movie.vote_average ?? null, providerVoteCount: movie.vote_count ?? 0,
  popularity: movie.popularity ?? 0, source: { name: "TMDB", url: `https://www.themoviedb.org/movie/${movie.id}` },
});
const sendMovieList = (res: Parameters<typeof success>[0], result: TmdbList) => success(res, result.results.map(normalize), 200, {
  page: result.page, totalPages: result.total_pages, totalResults: result.total_results, nextPage: result.page < result.total_pages ? result.page + 1 : null,
});

moviesRouter.get("/search", optionalAuth, validate(searchQuery, "query"), asyncRoute(async (req, res) => {
  const { q, page, language } = req.query as unknown as { q: string; page: number; language: string };
  sendMovieList(res, await tmdb<TmdbList>("/search/movie", { query: q, page, language, include_adult: "false" }));
}));

moviesRouter.get("/popular", optionalAuth, validate(listQuery, "query"), asyncRoute(async (req, res) => {
  const { page, language, region } = req.query as unknown as { page: number; language: string; region?: string };
  sendMovieList(res, await tmdb<TmdbList>("/movie/popular", { page, language, region }));
}));

moviesRouter.get("/trending", optionalAuth, validate(listQuery, "query"), asyncRoute(async (req, res) => {
  const { page, language } = req.query as unknown as { page: number; language: string };
  sendMovieList(res, await tmdb<TmdbList>("/trending/movie/week", { page, language }));
}));

moviesRouter.get("/provider/:providerMovieId", optionalAuth, validate(movieParams, "params"), asyncRoute(async (req, res) => {
  const { providerMovieId } = req.params as unknown as { providerMovieId: number };
  const movie = await tmdb<TmdbMovie & { credits?: { cast?: Array<{ id: number; name: string; character: string; profile_path?: string | null }>; crew?: Array<{ id: number; name: string; job: string }> }; videos?: { results?: Array<{ key: string; site: string; type: string; official?: boolean }> } }>(`/movie/${providerMovieId}`, { append_to_response: "credits,videos" });
  const director = movie.credits?.crew?.find((person) => person.job === "Director");
  const trailer = movie.videos?.results?.find((video) => video.site === "YouTube" && video.type === "Trailer" && video.official) ?? movie.videos?.results?.find((video) => video.site === "YouTube" && video.type === "Trailer");
  success(res, { ...normalize(movie), genres: movie.genres ?? [], cast: (movie.credits?.cast ?? []).slice(0, 12), director: director ?? null, trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null });
}));

moviesRouter.get("/genres", optionalAuth, asyncRoute(async (_req, res) => {
  const result = await tmdb<{ genres: Array<{ id: number; name: string }> }>("/genre/movie/list", { language: "en" });
  success(res, result.genres);
}));
