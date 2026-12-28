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
        // OMDb returns HTTP 200 with { Response: "False", Error: "..." } for some errors
        const data = response.data as any;
        if (data?.Response === "False") {
            const omdbError: string = data?.Error ?? "OMDb error";
            if (omdbError.toLowerCase().includes("request limit")) {
                throw new ApiError(503, "The movie data service has reached its daily request limit. Please try again tomorrow.", true);
            }
            if (omdbError.toLowerCase().includes("invalid api key")) {
                throw new ApiError(503, "The movie data service is not configured. Contact the site administrator.", true);
            }
            // Movie not found — let caller handle
            throw new ApiError(404, apiMessage[404], true);
        }
        return response.data;
    } catch (err) {
        if (err instanceof ApiError) throw err;
        const axiosErr = err as AxiosError<any>;
        const status = axiosErr.response?.status;
        // OMDb sends HTTP 401 when the daily request quota is exceeded
        if (status === 401) {
            const bodyError: string = axiosErr.response?.data?.Error ?? "";
            if (bodyError.toLowerCase().includes("request limit") || bodyError.toLowerCase().includes("invalid")) {
                throw new ApiError(503, "The movie data service has reached its daily request limit. Please try again tomorrow.", true);
            }
            throw new ApiError(503, "The movie data service is unavailable. Please try again later.", true);
        }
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

// ─── Dynamic keyword pools ────────────────────────────────────────────────────
// Using well-known film titles as search terms gets OMDB to return the actual
// famous movie plus page-varied related titles. Rotating across a large pool
// gives genuinely different results on every request.

const POPULAR_KEYWORDS = [
    // Classics & all-time greats
    "Schindler", "Godfather", "Shawshank", "Inception", "Interstellar",
    "Goodfellas", "Parasite", "Forrest Gump", "Gladiator", "Braveheart",
    "Pulp Fiction", "Fight Club", "The Matrix", "Whiplash", "Spotlight",
    "No Country", "There Will Be Blood", "Silence of the Lambs",
    "Blade Runner", "Apocalypse Now", "Chinatown", "Raging Bull",
    "12 Angry Men", "Lawrence of Arabia", "The Departed",
    // Recent acclaimed
    "Everything Everywhere", "CODA", "Belfast", "Nomadland", "Mank",
    "1917", "Joker", "Green Book", "Moonlight", "La La Land",
    "The Revenant", "Birdman", "Gravity", "Argo", "The Artist",
    "Arrival", "Mad Max Fury", "Ex Machina", "Get Out", "Hereditary",
];

const TRENDING_KEYWORDS = [
    // 2023–2024 widely discussed films
    "Oppenheimer", "Barbie", "Past Lives", "Poor Things", "Killers of the Flower",
    "The Zone of Interest", "American Fiction", "Saltburn", "Priscilla",
    "May December", "Ferrari", "Napoleon", "Maestro", "Nyad",
    "Asteroid City", "Mission Impossible Dead", "Indiana Jones Dial",
    "Guardians Galaxy", "Ant-Man Quantumania", "The Flash 2023",
    "Spider-Man Across", "John Wick Chapter 4", "Fast X",
    "Creed III", "M3GAN", "Knock at the Cabin", "Air 2023",
    "Cocaine Bear", "Dungeons Dragons", "Renfield 2023",
];

const LANGUAGE_KEYWORDS: Record<string, string[]> = {
    ta: ["Vikram", "Vada Chennai", "Kaithi", "Ponniyin Selvan", "Soorarai Pottru",
        "96 Tamil", "Asuran", "Karnan", "Super Deluxe", "Pariyerum Perumal"],
    te: ["RRR Telugu", "Baahubali", "Pushpa", "Arjun Reddy", "Ala Vaikunthapurramuloo",
        "Uppena", "Shyam Singha Roy", "Bheemla Nayak", "Dasara Telugu", "Hanu-Man"],
    hi: ["Dangal", "3 Idiots", "Andhadhun", "Drishyam Hindi", "Queen Hindi",
        "Article 15", "Tumbbad", "Stree Hindi", "Piku", "Masaan"],
    ml: ["Drishyam", "Kumbalangi Nights", "Jallikattu", "The Great Indian Kitchen",
        "Joji", "Malik", "Minnal Murali", "Home Malayalam", "Sara's", "Halal Love"],
    ko: ["Parasite", "Oldboy", "Train to Busan", "Burning Korean", "The Wailing",
        "Memories of Murder", "A Taxi Driver", "The Handmaiden", "Extreme Job", "Escape from Mogadishu"],
    ja: ["Spirited Away", "Your Name", "Princess Mononoke", "Shoplifters", "Drive My Car",
        "Hirokazu Koreeda", "Rashomon", "Seven Samurai", "Akira film", "Grave of the Fireflies"],
    fr: ["Amelie French", "The Artist French", "Blue is the Warmest", "Cache film",
        "A Prophet", "Intouchables", "La Haine", "Raw French", "Portrait Lady on Fire", "Mustang French"],
    en: ["Nolan film", "Spielberg film", "Coen Brothers", "Ridley Scott film",
        "Denis Villeneuve", "Christopher Nolan", "Scorsese film", "David Fincher"],
};

const LANGUAGE_NAME_TO_CODE: Record<string, string> = {
    English: "en", Tamil: "ta", Telugu: "te", Hindi: "hi",
    Malayalam: "ml", Korean: "ko", Japanese: "ja", French: "fr",
};

// ─── In-memory cache ─────────────────────────────────────────────────────────
// Avoids hitting OMDb on every page load. TTL is 10 minutes.

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}

const listCache = new Map<string, CacheEntry<ReturnType<typeof normalizeSearchItem>[]>>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getCached(key: string): ReturnType<typeof normalizeSearchItem>[] | null {
    const entry = listCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) { listCache.delete(key); return null; }
    return entry.data;
}

function setCache(key: string, data: ReturnType<typeof normalizeSearchItem>[]): void {
    listCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

// ─── Keyword fetch helpers ────────────────────────────────────────────────────
// Use ONLY the search endpoint (1 call per keyword instead of 2).
// The search result gives us enough data for a movie card: title, year, poster.

async function fetchByKeyword(keyword: string): Promise<ReturnType<typeof normalizeSearchItem> | null> {
    let searchData: OmdbSearchResponse;
    try {
        searchData = await omdbGet<OmdbSearchResponse>({ s: keyword, type: "movie" });
    } catch (err) {
        // Re-throw hard errors (rate limit, invalid key, service unavailable) so they propagate to the route
        if (err instanceof ApiError && err.statusCode >= 500) throw err;
        // Soft errors (404 "not found for this keyword") → skip this keyword
        return null;
    }
    if (!searchData.Search?.length) return null;
    const top = searchData.Search[0];
    if (top.Type !== "movie") return null;
    return normalizeSearchItem(top);
}

// Fetch N distinct movies by picking random keywords from the pool.
async function fetchMoviesFromKeywords(
    pool: string[],
    count: number
): Promise<ReturnType<typeof normalizeSearchItem>[]> {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const seen = new Set<string>();
    const results: ReturnType<typeof normalizeSearchItem>[] = [];

    // Fetch in sequential batches of 3 to respect OMDb rate limits
    const batchSize = 3;
    for (let i = 0; i < shuffled.length && results.length < count; i += batchSize) {
        const batch = shuffled.slice(i, i + batchSize);
        const fetched = await Promise.all(batch.map((kw) => fetchByKeyword(kw)));
        for (const movie of fetched) {
            if (movie && !seen.has(movie.providerMovieId) && results.length < count) {
                seen.add(movie.providerMovieId);
                results.push(movie);
            }
        }
    }

    return results;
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

        let data: OmdbSearchResponse;
        try {
            data = await omdbGet<OmdbSearchResponse>(params);
        } catch (err) {
            // 404 from omdbGet means "no results found" for a search — return empty
            if (err instanceof ApiError && err.statusCode === 404) {
                return res.status(200).json({
                    success: true,
                    data: [],
                    meta: { page, totalResults: 0, totalPages: 0, hasMore: false },
                });
            }
            throw err;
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
 * Returns movies fetched via randomly selected well-known film title keywords.
 * Cached for 10 minutes to conserve OMDb daily quota.
 */
route.get("/popular", async (_req: Request, res: Response, next: Function) => {
    try {
        const cached = getCached("popular");
        if (cached) return res.status(200).json({ success: true, data: cached });
        const movies = await fetchMoviesFromKeywords(POPULAR_KEYWORDS, 10);
        setCache("popular", movies);
        return res.status(200).json({ success: true, data: movies });
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/movies/trending
 * Returns movies from recent/trending film keywords.
 * Cached for 10 minutes to conserve OMDb daily quota.
 */
route.get("/trending", async (_req: Request, res: Response, next: Function) => {
    try {
        const cached = getCached("trending");
        if (cached) return res.status(200).json({ success: true, data: cached });
        const movies = await fetchMoviesFromKeywords(TRENDING_KEYWORDS, 10);
        setCache("trending", movies);
        return res.status(200).json({ success: true, data: movies });
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/movies/by-language?languages=Tamil,Korean&limit=8
 * Returns movies fetched using language-specific film title keywords.
 * Cached per language set for 10 minutes.
 */
route.get("/by-language", async (req: Request, res: Response, next: Function) => {
    try {
        const rawLanguages = String(req.query.languages ?? "").trim();
        const limit = Math.min(Math.max(1, Number(req.query.limit) || 8), 20);

        if (!rawLanguages) {
            return res.status(200).json({ success: true, data: [] });
        }

        const requestedLanguages = rawLanguages.split(",").map((l) => l.trim()).filter(Boolean);
        const codes = [...new Set(
            requestedLanguages
                .map((name) => LANGUAGE_NAME_TO_CODE[name] ?? name.toLowerCase())
                .filter((code) => LANGUAGE_KEYWORDS[code])
        )];

        if (!codes.length) {
            return res.status(200).json({ success: true, data: [] });
        }

        const cacheKey = `by-language:${codes.sort().join(",")}:${limit}`;
        const cached = getCached(cacheKey);
        if (cached) return res.status(200).json({ success: true, data: cached });

        const perLanguage = Math.ceil(limit / codes.length);
        const batches = await Promise.all(
            codes.map((code) => fetchMoviesFromKeywords(LANGUAGE_KEYWORDS[code], perLanguage).catch(() => []))
        );

        // Interleave so each language gets fair representation
        const interleaved: ReturnType<typeof normalizeSearchItem>[] = [];
        const maxLen = Math.max(...batches.map((b) => b.length));
        for (let i = 0; i < maxLen && interleaved.length < limit; i++) {
            for (const batch of batches) {
                if (i < batch.length && interleaved.length < limit) {
                    interleaved.push(batch[i]);
                }
            }
        }

        // Deduplicate by IMDb ID
        const seen = new Set<string>();
        const unique = interleaved.filter((m) => {
            if (seen.has(m.providerMovieId)) return false;
            seen.add(m.providerMovieId);
            return true;
        });

        setCache(cacheKey, unique);
        return res.status(200).json({ success: true, data: unique });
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

        return res.status(200).json({ success: true, data: normalizeDetail(data) });
    } catch (err) {
        next(err);
    }
});

export default route;
