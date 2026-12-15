/*************************************************
 * CineCircle
 * DiscoverPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Film, Search, SlidersHorizontal, X } from "lucide-react";
import { MovieCard } from "../../components/views/MovieCard";
import { EmptyState } from "../../components/views/EmptyState";
import { IMovie } from "../../entities";
import { movies, genres, languages } from "../../utils/storeData";
import { apiConfigured, apiRequest } from "../../api";
import { transformApiMovie } from "../../utils/helpers";

export function DiscoverPage() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  const [query, setQuery] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(query);
  const [genre, setGenre] = useState("All films");
  const [language, setLanguage] = useState("All languages");
  const [year, setYear] = useState("Any year");
  const [remoteMovies, setRemoteMovies] = useState<IMovie[] | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogRetry, setCatalogRetry] = useState(0);

  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [location.search]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!apiConfigured) { setRemoteMovies(null); return; }
    let active = true;
    setCatalogLoading(true);
    setCatalogError("");
    const path = debounced.trim()
      ? `/movies/search?q=${encodeURIComponent(debounced.trim())}&page=1`
      : "/movies/popular";
    void apiRequest<any[]>(path)
      .then((items) => {
        if (active) setRemoteMovies((Array.isArray(items) ? items : []).map(transformApiMovie));
      })
      .catch((error: Error) => { if (active) { setRemoteMovies(null); setCatalogError(error.message); } })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [debounced, catalogRetry]);

  const localFiltered = useMemo(() => {
    return movies.filter((movie) => {
      const matchesQuery = !debounced || `${movie.title} ${movie.director} ${movie.genres.join(" ")}`.toLowerCase().includes(debounced.toLowerCase());
      const matchesGenre = genre === "All films" || movie.genres.includes(genre);
      const matchesLanguage = language === "All languages" || movie.language === language;
      const matchesYear = year === "Any year" || movie.year === Number(year);
      return matchesQuery && matchesGenre && matchesLanguage && matchesYear;
    });
  }, [debounced, genre, language, year]);

  const filtered = (remoteMovies ?? localFiltered).filter(
    (movie) =>
      (genre === "All films" || movie.genres.includes(genre)) &&
      (language === "All languages" || movie.language === language) &&
      (year === "Any year" || movie.year === Number(year))
  );

  const render_heading = () => (
    <div className="page-heading">
      <div>
        <div className="eyebrow">THE MOVIE SHELF</div>
        <h1>Find your next favorite.</h1>
        <p>A good film is out there. Let's find the one that feels like yours.</p>
      </div>
    </div>
  );

  const render_search = () => (
    <div className="discover-search">
      <Search size={19} />
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by title, director, or mood..."
        aria-label="Search movies"
      />
      {query && (
        <button className="icon-button" onClick={() => setQuery("")} aria-label="Clear search">
          <X size={16} />
        </button>
      )}
      <kbd>↵</kbd>
    </div>
  );

  const render_filters = () => (
    <div className="filter-row">
      <div className="filter-label"><SlidersHorizontal size={15} /> FILTER BY</div>
      <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filter by genre">
        {genres.map((item) => <option key={item}>{item}</option>)}
      </select>
      <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Filter by language">
        {languages.map((item) => <option key={item}>{item}</option>)}
      </select>
      <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Filter by year">
        {["Any year", "2024", "2023", "2022", "2020", "2019"].map((item) => <option key={item}>{item}</option>)}
      </select>
      <span className="result-count">{catalogLoading ? "Searching…" : `${filtered.length} films`}</span>
    </div>
  );

  const render_grid = () => {
    if (filtered.length) {
      return <div className="movie-grid">{filtered.map((movie) => <MovieCard key={movie.id} movie={movie} />)}</div>;
    }
    return (
      <EmptyState
        icon={<Film />}
        title="No films found"
        text="Try a different title or loosen up the filters."
        action={
          <button className="button button-quiet" onClick={() => { setGenre("All films"); setLanguage("All languages"); setYear("Any year"); setQuery(""); }}>
            Clear filters
          </button>
        }
      />
    );
  };

  return (
    <div className="page-content">
      {render_heading()}
      {render_search()}
      {render_filters()}
      {catalogError && (
        <div className="catalog-note">
          <span>Using the CineCircle shelf while the movie catalogue is unavailable.</span>
          <button onClick={() => setCatalogRetry((v) => v + 1)}>Retry</button>
        </div>
      )}
      {!query && genre === "All films" && language === "All languages" && (
        <div className="discovery-callout">
          <div className="callout-symbol">✳</div>
          <div>
            <b>More than a mood. A whole movie night.</b>
            <span>Explore stories across languages, places, and points of view.</span>
          </div>
          <span className="callout-tag">MADE FOR YOUR KIND OF CINEMA</span>
        </div>
      )}
      <div className="section-heading">
        <div>
          <h2>{query ? `Results for "${query}"` : "A little bit of everything"}</h2>
          <span>Curated from the films your circle can't stop talking about.</span>
        </div>
        <button className="text-button" onClick={() => { setGenre("All films"); setLanguage("All languages"); setYear("Any year"); setQuery(""); }}>
          Reset filters <X size={13} />
        </button>
      </div>
      {render_grid()}
    </div>
  );
}
