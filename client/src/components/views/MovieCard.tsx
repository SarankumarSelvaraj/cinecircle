/*************************************************
 * CineCircle
 * MovieCard.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { Link } from "react-router-dom";
import { Plus, BookmarkCheck } from "lucide-react";
import { IMovie } from "../../entities";
import { useStore } from "../../hooks/useStore";
import { Poster } from "./Poster";
import { Rating } from "./Rating";

type MovieCardProps = {
  movie: IMovie;
  compact?: boolean;
};

export function MovieCard({ movie, compact = false }: MovieCardProps) {
  const { watchlist, toggleWatchlist } = useStore();
  const saved = Boolean(watchlist[movie.id]);

  return (
    <article className={`movie-card ${compact ? "movie-card-compact" : ""}`}>
      <Link className="poster-link" to={`/movies/${movie.id}`}>
        <Poster movie={movie} />
      </Link>
      <button
        className={`poster-save ${saved ? "saved" : ""}`}
        aria-label={saved ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
        onClick={() => toggleWatchlist(movie.id, movie)}
      >
        {saved ? <BookmarkCheck size={16} /> : <Plus size={16} />}
      </button>
      <div className="movie-card-meta">
        <Link to={`/movies/${movie.id}`} className="movie-title">{movie.title}</Link>
        <div>
          <span>{movie.year}</span>
          <span className="meta-dot">·</span>
          <Rating value={movie.rating} small />
        </div>
      </div>
    </article>
  );
}
