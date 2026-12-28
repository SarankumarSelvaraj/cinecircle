/*************************************************
 * CineCircle
 * LanguageSuggestionsSection.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { Link } from "react-router-dom";
import { Globe, RefreshCw } from "lucide-react";
import { useLanguageSuggestions } from "../../hooks/useLanguageSuggestions";
import { MovieCard } from "./MovieCard";
import { MovieGridSkeleton } from "./MovieCardSkeleton";

type LanguageSuggestionsSectionProps = {
  languages: string[];
};

export function LanguageSuggestionsSection({ languages }: LanguageSuggestionsSectionProps) {
  const result = useLanguageSuggestions(languages, 8);

  if (!languages.length) {
    return render_no_languages();
  }

  if (result.status === "idle") return null;

  if (result.status === "loading") {
    return <MovieGridSkeleton count={8} />;
  }

  if (result.status === "error") {
    return (
      <div className="profile-empty">
        <span>✳</span>
        <b>Couldn't load suggestions right now.</b>
        <p>{result.message}</p>
      </div>
    );
  }

  if (!result.movies.length) {
    return render_no_languages();
  }

  return (
    <div className="language-suggestions">
      <div className="language-suggestions-header">
        <Globe size={15} />
        <span>
          Picked for your love of{" "}
          <strong>{languages.join(", ")}</strong> cinema
        </span>
        <Link className="text-button" to="/discover">
          Explore more <RefreshCw size={12} />
        </Link>
      </div>
      <div className="movie-grid">
        {result.movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
    </div>
  );
}

function render_no_languages() {
  return (
    <div className="profile-empty">
      <span>✳</span>
      <b>Tell us your cinema languages.</b>
      <p>Add your preferred languages in settings and we'll suggest films that feel like home.</p>
      <Link className="button button-quiet" to="/settings/profile">
        Update preferences
      </Link>
    </div>
  );
}
