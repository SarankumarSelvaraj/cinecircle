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
import { IMovie } from "../../entities";
import { apiConfigured, apiRequest } from "../../api";
import { transformApiMovie } from "../../utils/helpers";

export function TrendingPage() {
  const [trendingMovies, setTrendingMovies] = useState<IMovie[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!apiConfigured) return;
    let active = true;
    setLoading(true);
    setError("");
    void apiRequest<any[]>("/movies/trending")
      .then((items) => {
        if (active) setTrendingMovies((Array.isArray(items) ? items : []).map(transformApiMovie));
      })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const featured = trendingMovies[0];
  const rest = trendingMovies.slice(1, 9);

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
    if (loading) {
      return <div className="profile-loading" role="status">Loading trending films…</div>;
    }
    if (error) {
      return (
        <div className="catalog-note">
          <span>Could not load trending films.</span>
          <button onClick={() => setRetry((v) => v + 1)}>Retry</button>
        </div>
      );
    }
    if (!rest.length) {
      return (
        <EmptyState
          icon={<Film />}
          title="Nothing trending yet"
          text="Check back soon for films your circle is talking about."
        />
      );
    }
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
          {rest.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="page-content">
      {render_heading()}
      {render_feature()}
      {render_grid()}
    </div>
  );
}
