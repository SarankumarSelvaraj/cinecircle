/*************************************************
 * CineCircle
 * TrendingPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Film, TrendingUp } from "lucide-react";
import { Poster } from "../../components/views/Poster";
import { Rating } from "../../components/views/Rating";
import { MovieCard } from "../../components/views/MovieCard";
import { EmptyState } from "../../components/views/EmptyState";
import { MovieGridSkeleton, TrendingFeatureSkeleton } from "../../components/views/MovieCardSkeleton";
import { IMovie } from "../../entities";
import { movies as fallbackMovies } from "../../utils/storeData";
import { apiConfigured, apiRequest } from "../../api";
import { transformApiMovie } from "../../utils/helpers";
import { useStore } from "../../hooks/useStore";

export function TrendingPage() {
  const { addMoviesToCatalog } = useStore();
  const [movies, setMovies] = useState<IMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!apiConfigured) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    apiRequest<any[]>("/movies/trending")
      .then((items) => {
        if (!active) return;
        const mapped = (Array.isArray(items) ? items : []).map(transformApiMovie);
        setMovies(mapped);
        addMoviesToCatalog(mapped);
      })
      .catch(() => {
        // Fall back to curated movies so the page isn't empty when the API is unavailable
        if (active) {
          setMovies(fallbackMovies);
          addMoviesToCatalog(fallbackMovies);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const featured = movies[0] ?? null;
  const rest = movies.slice(1);

  const render_heading = () => (
    <div className="page-heading">
      <div>
        <div className="eyebrow">THE CIRCLE RIGHT NOW</div>
        <h1>Stories in motion.</h1>
        <p>Films people are watching, saving, and talking about this week.</p>
      </div>
    </div>
  );

  const render_feature = () => {
    if (!featured) return null;
    return (
      <div className="trending-feature">
        <div className="trending-feature-art">
          <Poster movie={featured} />
        </div>
        <div>
          <div className="feature-badge inline-badge">
            <TrendingUp size={12} /> MOVING THROUGH THE CIRCLE
          </div>
          <h2>{featured.title}</h2>
          <p>{featured.overview}</p>
          <div className="feature-meta">
            <Rating value={featured.rating} />
            <span>·</span>
            <span>{featured.year}</span>
            {featured.genres.length > 0 && (
              <><span>·</span><span>{featured.genres.join(" / ")}</span></>
            )}
          </div>
          <Link className="button button-primary" to={`/movies/${featured.id}`}>
            Explore the conversation <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  };

  const render_grid = () => {
    if (!rest.length) return null;
    return (
      <>
        <div className="section-heading">
          <div>
            <h2>Rising in your circle</h2>
            <span>Good films find their people.</span>
          </div>
          <span className="live-note">
            <i className="live-dot" /> UPDATED TODAY
          </span>
        </div>
        <div className="movie-grid">
          {rest.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
        </div>
      </>
    );
  };

  return (
    <div className="page-content">
      {render_heading()}

      {loading && (
        <>
          <TrendingFeatureSkeleton />
          <MovieGridSkeleton count={8} />
        </>
      )}

      {!loading && error && (
        <div className="catalog-note">
          <span>Could not load trending films — {error}</span>
          <button onClick={() => setRetry((v) => v + 1)}>Retry</button>
        </div>
      )}

      {!loading && !error && !movies.length && (
        <EmptyState
          icon={<Film />}
          title="Nothing trending yet"
          text="Check back soon for films your circle is talking about."
        />
      )}

      {!loading && !error && movies.length > 0 && (
        <>
          {render_feature()}
          {render_grid()}
        </>
      )}
    </div>
  );
}
