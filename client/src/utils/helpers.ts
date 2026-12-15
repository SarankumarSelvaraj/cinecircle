/*************************************************
 * CineCircle
 * helpers.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { IMovie } from "../entities";

/**
 * Generate avatar initials from display name
 */
export function getAvatarInitials(displayName: string): string {
  return displayName
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase() || "CC";
}

/**
 * Format runtime from minutes to hours and minutes
 */
export function formatRuntime(minutes?: number | null): string {
  if (!minutes) return "—";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

/**
 * Get movie colors based on ID
 */
const movieColors: Array<[string, string]> = [
  ["#d18b65", "#425b62"],
  ["#729576", "#d4a25b"],
  ["#5986a6", "#bd8f7a"],
  ["#ce994e", "#684e45"],
  ["#ad8560", "#51616a"],
];

export function getMovieColors(movieId: number): [string, string] {
  return movieColors[movieId % movieColors.length];
}

/**
 * Map genre IDs to names
 */
export const genreIds: Record<string, number> = {
  Drama: 18,
  Romance: 10749,
  "Sci-Fi": 878,
  Comedy: 35,
  Thriller: 53,
  Action: 28,
  Mystery: 9648,
  Adventure: 12,
  Documentary: 99,
  Classic: 18,
  Indie: 18,
};

export const genreNames: Record<number, string> = Object.fromEntries(
  Object.entries(genreIds).map(([name, id]) => [id, name])
);

/**
 * Map language codes to names
 */
export const languageCodes: Record<string, string> = {
  English: "en",
  Tamil: "ta",
  Telugu: "te",
  Hindi: "hi",
  Malayalam: "ml",
  Korean: "ko",
  Japanese: "ja",
  French: "fr",
};

export const languageNames: Record<string, string> = Object.fromEntries(
  Object.entries(languageCodes).map(([name, code]) => [code, name])
);

/**
 * Format date to relative time
 */
export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const target = typeof date === "string" ? new Date(date) : date;
  const diffMs = now.getTime() - target.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;

  return `${Math.floor(diffDays / 365)}y ago`;
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate username format
 */
export function isValidUsername(username: string): boolean {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  return usernameRegex.test(username);
}

/**
 * Transform an OMDB API movie (from server) to the local IMovie format.
 *
 * OMDB shape:
 *   provider: "OMDB"
 *   providerMovieId: "tt0111161"  (IMDb ID string)
 *   title, year, overview (Plot), posterPath, runtime (number|null),
 *   genres: string[]  e.g. ["Drama", "Crime"]
 *   director: string | null
 *   language: string | null  e.g. "English"
 *   imdbRating: number | null  (0–10 scale)
 *   imdbVotes: string | null
 */
export function transformApiMovie(apiMovie: any): IMovie {
  // Use providerMovieId as a stable string key for OMDB (tt…) or numeric for TMDB
  const id = String(apiMovie.providerMovieId ?? apiMovie.imdbID ?? "unknown");

  // For color derivation use a stable numeric seed from the id
  const colorSeed = id.replace(/\D/g, "").slice(-6);
  const colors = getMovieColors(Number(colorSeed) || id.length);

  // Rating: OMDB imdbRating is 0–10; convert to 0–5
  const imdbRating = typeof apiMovie.imdbRating === "number" ? apiMovie.imdbRating : null;
  const providerRating = typeof apiMovie.providerRating === "number" ? apiMovie.providerRating : null;
  const rawRating = imdbRating ?? providerRating ?? 0;
  // If value > 5 it's on a 10-point scale; halve it
  const rating = rawRating > 5 ? Math.max(0, Math.min(5, rawRating / 2)) : Math.max(0, Math.min(5, rawRating));

  // Language: OMDB returns a full string like "English, Tamil"; take the first
  const rawLanguage: string =
    apiMovie.language ?? languageNames[apiMovie.originalLanguage ?? ""] ?? "English";
  const language = rawLanguage.split(",")[0].trim();

  // Genres: OMDB returns string[]; TMDB returns genreIds
  const genres: string[] = Array.isArray(apiMovie.genres)
    ? (apiMovie.genres as string[]).slice(0, 3)
    : (apiMovie.genreIds ?? [])
      .map((gid: number) => genreNames[gid] ?? "Cinema")
      .slice(0, 3);

  // Director: OMDB returns a string directly; TMDB wraps it in { name }
  const director: string =
    typeof apiMovie.director === "string"
      ? apiMovie.director
      : apiMovie.director?.name ?? "Unknown";

  return {
    id,
    providerMovieId: id,
    provider: (apiMovie.provider as "OMDB" | "TMDB") ?? "OMDB",
    title: apiMovie.title ?? "Untitled",
    year: apiMovie.year ?? (Number(String(apiMovie.releaseDate ?? "").slice(0, 4)) || undefined),
    rating,
    imdbRating,
    providerRating,
    votes: String(apiMovie.imdbVotes ?? apiMovie.providerVoteCount ?? 0),
    genres,
    genreIds: apiMovie.genreIds ?? [],
    language,
    originalLanguage: apiMovie.originalLanguage,
    runtime: apiMovie.runtime ?? null,
    runtimeDisplay: formatRuntime(apiMovie.runtime ?? null),
    director,
    overview: apiMovie.overview ?? "No overview available.",
    poster: apiMovie.posterPath ?? "",
    posterPath: apiMovie.posterPath ?? null,
    backdropPath: apiMovie.backdropPath ?? null,
    releaseDate: apiMovie.releaseDate,
    accent: colors[0],
    accent2: colors[1],
  };
}
