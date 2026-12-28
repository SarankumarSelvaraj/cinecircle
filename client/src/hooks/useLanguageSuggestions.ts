/*************************************************
 * CineCircle
 * useLanguageSuggestions.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useEffect, useState } from "react";
import { IMovie } from "../entities";
import { apiConfigured, apiRequest } from "../api";
import { transformApiMovie } from "../utils/helpers";
import { useStore } from "./useStore";

export type LanguageSuggestionsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; movies: IMovie[] }
  | { status: "error"; message: string };

/**
 * Fetches movie suggestions for the given language display names (e.g. ["Tamil", "Korean"]).
 * Falls back to catalog movies filtered by those languages when the API is not configured.
 */
export function useLanguageSuggestions(languages: string[], limit = 8): LanguageSuggestionsState {
  const { catalogMovies, addMoviesToCatalog } = useStore();
  const [state, setState] = useState<LanguageSuggestionsState>({ status: "idle" });

  useEffect(() => {
    if (!languages.length) {
      setState({ status: "idle" });
      return;
    }

    // Local-only fallback: filter catalog movies that match selected languages
    if (!apiConfigured) {
      const matched = catalogMovies.filter((m) => languages.includes(m.language)).slice(0, limit);
      setState({ status: "success", movies: matched });
      return;
    }

    let active = true;
    setState({ status: "loading" });

    const encoded = encodeURIComponent(languages.join(","));
    apiRequest<any[]>(`/movies/by-language?languages=${encoded}&limit=${limit}`)
      .then((items) => {
        if (!active) return;
        const mapped = (Array.isArray(items) ? items : []).map(transformApiMovie);
        addMoviesToCatalog(mapped);
        setState({ status: "success", movies: mapped });
      })
      .catch((err: Error) => {
        if (!active) return;
        // Soft fallback: show catalog matches so the section is never empty
        const fallback = catalogMovies.filter((m) => languages.includes(m.language)).slice(0, limit);
        if (fallback.length) {
          setState({ status: "success", movies: fallback });
        } else {
          setState({ status: "error", message: err.message });
        }
      });

    return () => {
      active = false;
    };
  }, [languages.join(","), limit]);

  return state;
}
