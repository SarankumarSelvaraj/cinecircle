/*************************************************
 * CineCircle
 * Poster.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { CSSProperties } from "react";
import { IMovie } from "../../entities";

type PosterProps = {
  movie: IMovie;
  className?: string;
};

export function Poster({ movie, className = "" }: PosterProps) {
  return (
    <div
      className={`poster ${className}`}
      style={{ "--poster-a": movie.accent, "--poster-b": movie.accent2 } as CSSProperties}
    >
      <div className="poster-art">
        <span className="poster-orb" />
        <span className="poster-horizon" />
        <span className="poster-grain" />
      </div>
      <img
        src={movie.poster?.startsWith("http") ? movie.poster : movie.poster ? `https://image.tmdb.org/t/p/w500${movie.poster}` : ""}
        alt={`${movie.title} poster`}
        loading="lazy"
        onError={(e) => { e.currentTarget.style.display = "none"; }}
      />
      <div className="poster-fade" />
      <div className="poster-copy">
        <small>{movie.year} · {movie.language.toUpperCase()}</small>
        <strong>{movie.title}</strong>
        <span>{movie.genres.slice(0, 2).join(" · ")}</span>
      </div>
      <div className="poster-rating">
        ★ {movie.rating.toFixed(1)}
      </div>
    </div>
  );
}
