/*************************************************
 * CineCircle
 * route.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Request, Response } from "express";
import axios, { AxiosError } from "axios";
import Joi from "joi";
import config from "../../config/config";
import { ApiError } from "../../utils/apiError";
import { apiMessage } from "../../utils/apiMessage";

const route = express.Router();

// ─── OMDb response types ─────────────────────────────────────────────────────

interface OmdbSearchItem {
    imdbID: string;
    Title: string;
    Year: string;
    Type: string;
    Poster: string;
}

interface OmdbSearchResponse {
    Search?: OmdbSearchItem[];
    totalResults?: string;
    Response: "True" | "False";
    Error?: string;
}

interface OmdbMovieDetail {
    imdbID: string;
    Title: string;
    Year: string;
    Rated: string;
    Released: string;
    Runtime: string;
    Genre: string;
    Director: string;
    Writer: string;
    Actors: string;
    Plot: string;
    Language: string;
    Country: string;
    Awards: string;
    Poster: string;
    Ratings: Array<{ Source: string; Value: string }>;
    imdbRating: string;
    imdbVotes: string;
    Type: string;
    Response: "True" | "False";
    Error?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function omdbApiKey(): string {
    if (!config.omdb.apiKey) {
        throw new ApiError(503, "Movie search is unavailable until an OMDb API key is configured.", true);
    }
    return config.omdb.apiKey;
}

async function omdbGet<T>(params: Record<string, string | number>): Promise<T> {
    try {
        const response = await axios.get<T>(config.omdb.baseUrl, {
            params: { apikey: omdbApiKey(), ...params },
            timeout: 8000,
            headers: { Accept: "application/json" },
        });
        return response.data;
    } catch (err) {
        const status = (err as AxiosError).response?.status;
        throw new ApiError(
            status === 404 ? 404 : 502,
            status === 404 ? apiMessage[404] : apiMessage.externalApiError,
            true,
        );
    }
}

function parsePosterUrl(poster: string): string | null {
    return !poster || poster === "N/A" ? null : poster;
}

function parseRuntime(runtime: string): number | null {
    const match = runtime?.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : null;
}

function parseYear(year: string): number | null {
    const match = year?.match(/(\d{4})/);
    return match ? parseInt(match[1], 10) : null;
}

function parseImdbRating(rating: string): number | null {
    const val = parseFloat(rating);
    return isNaN(val) ? null : val;
}

function normalizeSearchItem(item: OmdbSearchItem) {
    return {
        provider: "OMDB",
        providerMovieId: item.imdbID,
        title: item.Title,
        year: parseYear(item.Year),
        posterPath: parsePosterUrl(item.Poster),
        type: item.Type,
        source: { name: "OMDb", url: `https://www.imdb.com/title/${item.imdbID}` },
    };
}

function normalizeDetail(movie: OmdbMovieDetail) {
    return {
        provider: "OMDB",
        providerMovieId: movie.imdbID,
        title: movie.Title,
        year: parseYear(movie.Year),
        rated: movie.Rated !== "N/A" ? movie.Rated : null,
        released: movie.Released !== "N/A" ? movie.Released : null,
        runtime: parseRuntime(movie.Runtime),
        genres: movie.Genre !== "N/A" ? movie.Genre.split(", ") : [],
        director: movie.Director !== "N/A" ? movie.Director : null,
        writers: movie.Writer !== "N/A" ? movie.Writer.split(", ") : [],
        cast: movie.Actors !== "N/A" ? movie.Actors.split(", ") : [],
        overview: movie.Plot !== "N/A" ? movie.Plot : "",
        language: movie.Language !== "N/A" ? movie.Language : null,
        country: movie.Country !== "N/A" ? movie.Country : null,
        awards: movie.Awards !== "N/A" ? movie.Awards : null,
        posterPath: parsePosterUrl(movie.Poster),
        ratings: movie.Ratings ?? [],
        imdbRating: parseImdbRating(movie.imdbRating),
        imdbVotes: movie.imdbVotes !== "N/A" ? movie.imdbVotes : null,
        type: movie.Type,
        source: { name: "OMDb", url: `https://www.imdb.com/title/${movie.imdbID}` },
    };
}

// ─── Validation schemas ───────────────────────────────────────────────────────

const searchSchema = Joi.object({
    q: Joi.string().trim().min(1).max(100).required(),
    page: Joi.number().integer().min(1).max(100).default(1),
    type: Joi.string().valid("movie", "series", "episode").default("movie"),
    year: Joi.number().integer().min(1888).max(new Date().getFullYear() + 2).optional(),
});

const detailSchema = Joi.object({
    imdbId: Joi.string()
        .pattern(/^tt\d+$/)
        .required(),
});

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /api/v1/movies/search?q=&page=&type=&year=
 * Search movies by title.
 */
route.get("/search", async (req: Request, res: Response, next: Function) => {
    try {
        const { error, value } = searchSchema.validate(req.query, { abortEarly: false, convert: true });
        if (error) {
            return next(new ApiError(400, error.details.map((d) => d.message).join(", "), true));
        }

        const { q, page, type, year } = value as { q: string; page: number; type: string; year?: number };

        const params: Record<string, string | number> = { s: q, page, type };
        if (year) params.y = year;

        const data = await omdbGet<OmdbSearchResponse>(params);

        if (data.Response === "False") {
            return res.status(200).json({
                success: true,
                data: [],
                meta: { page, totalResults: 0, totalPages: 0, hasMore: false },
            });
        }

        const totalResults = parseInt(data.totalResults ?? "0", 10);
        const totalPages = Math.ceil(totalResults / 10);

        return res.status(200).json({
            success: true,
            data: (data.Search ?? []).map(normalizeSearchItem),
            meta: { page, totalResults, totalPages, hasMore: page < totalPages },
        });
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/movies/popular
 * Returns a curated list of well-known titles as a "popular" fallback.
 * OMDb does not have a native popular/trending endpoint, so we fetch a fixed
 * set of classic and recent titles. Replace IMDb IDs as needed.
 */
route.get("/popular", async (_req: Request, res: Response, next: Function) => {
    try {
        const popularImdbIds = [
            "tt0111161", // The Shawshank Redemption
            "tt0068646", // The Godfather
            "tt0468569", // The Dark Knight
            "tt0071562", // The Godfather Part II
            "tt0050083", // 12 Angry Men
            "tt0108052", // Schindler's List
            "tt0167260", // The Lord of the Rings: The Return of the King
            "tt0110912", // Pulp Fiction
            "tt0120737", // The Lord of the Rings: The Fellowship of the Ring
            "tt0060196", // The Good, the Bad and the Ugly
        ];

        const results = await Promise.allSettled(
            popularImdbIds.map((id) => omdbGet<OmdbMovieDetail>({ i: id, plot: "short" })),
        );

        const movies = results
            .filter((r): r is PromiseFulfilledResult<OmdbMovieDetail> => r.status === "fulfilled" && r.value.Response === "True")
            .map((r) => normalizeDetail(r.value));

        return res.status(200).json({ success: true, data: movies });
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/movies/trending
 * Returns a curated set of recent and widely discussed films as "trending".
 * Update these IMDb IDs periodically to keep the list fresh.
 */
route.get("/trending", async (_req: Request, res: Response, next: Function) => {
    try {
        const trendingImdbIds = [
            "tt1375666", // Inception
            "tt0137523", // Fight Club
            "tt0816692", // Interstellar
            "tt1392190", // Mad Max: Fury Road
            "tt0245429", // Spirited Away
            "tt0120689", // The Green Mile
            "tt2582802", // Whiplash
            "tt1305806", // The Secret in Their Eyes
            "tt0114369", // Se7en
            "tt0317248", // City of God
        ];

        const results = await Promise.allSettled(
            trendingImdbIds.map((id) => omdbGet<OmdbMovieDetail>({ i: id, plot: "short" })),
        );

        const movies = results
            .filter((r): r is PromiseFulfilledResult<OmdbMovieDetail> => r.status === "fulfilled" && r.value.Response === "True")
            .map((r) => normalizeDetail(r.value));

        return res.status(200).json({ success: true, data: movies });
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/movies/provider/:imdbId
 * Get full details for a movie by its IMDb ID (e.g. tt0111161).
 */
route.get("/provider/:imdbId", async (req: Request, res: Response, next: Function) => {
    try {
        const { error, value } = detailSchema.validate(req.params, { abortEarly: false });
        if (error) {
            return next(new ApiError(400, error.details.map((d) => d.message).join(", "), true));
        }

        const data = await omdbGet<OmdbMovieDetail>({ i: value.imdbId, plot: "full" });

        if (data.Response === "False") {
            return next(new ApiError(404, apiMessage[404], true));
        }

        return res.status(200).json({ success: true, data: normalizeDetail(data) });
    } catch (err) {
        next(err);
    }
});

export default route;
