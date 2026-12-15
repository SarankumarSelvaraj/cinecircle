/*************************************************
 * CineCircle
 * WatchlistPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Bookmark, BookmarkCheck, Check, ChevronDown, Compass, Eye, X } from "lucide-react";
import { useStore } from "../../hooks/useStore";
import { MovieCard } from "../../components/views/MovieCard";
import { EmptyState } from "../../components/views/EmptyState";
import { movies as seedMovies } from "../../utils/storeData";

export function WatchlistPage() {
  const { watchlist, setWatched, toggleWatchlist, catalogMovies } = useStore();
  const [tab, setTab] = useState<"want" | "watched">("want");

  // Merge seeded movies with API-fetched catalog movies (deduplicated by id)
  const allMovies = [
    ...seedMovies,
    ...catalogMovies.filter((cm) => !seedMovies.some((sm) => sm.id === cm.id)),
  ];

  const list = allMovies.filter((movie) => watchlist[movie.id] === tab);
  const wantCount = Object.values(watchlist).filter((s) => s === "want").length;
  const watchedCount = Object.values(watchlist).filter((s) => s === "watched").length;

  const render_heading = () => (
    <div className="page-heading">
      <div>
        <div className="eyebrow">YOUR PERSONAL CINEMA</div>
        <h1>A list that gets you.</h1>
        <p>Every film you want to meet, and every one you already have.</p>
      </div>
      <div className="watchlist-stat">
        <BookmarkCheck size={17} />
        <span><b>{Object.keys(watchlist).length}</b> films collected</span>
      </div>
    </div>
  );

  const render_summary = () => (
    <div className="watchlist-summary">
      <div className="summary-item">
        <span>WAITING FOR YOU</span>
        <b>{String(wantCount).padStart(2, "0")}</b>
        <small>films to discover</small>
      </div>
      <span className="summary-divider" />
      <div className="summary-item">
        <span>ALREADY A MEMORY</span>
        <b>{String(watchedCount).padStart(2, "0")}</b>
        <small>films you've watched</small>
      </div>
      <div className="summary-art"><span /><span /><span /></div>
    </div>
  );

  const render_tabs = () => (
    <div className="watchlist-tabs">
      <button onClick={() => setTab("want")} className={tab === "want" ? "active" : ""}>
        Want to watch <span>{wantCount}</span>
      </button>
      <button onClick={() => setTab("watched")} className={tab === "watched" ? "active" : ""}>
        Watched <span>{watchedCount}</span>
      </button>
      <button className="sort-trigger">
        <ArrowDownUp size={14} /> Recently added <ChevronDown size={13} />
      </button>
    </div>
  );

  const render_list = () => {
    if (!list.length) {
      return (
        <EmptyState
          icon={<Bookmark />}
          title={tab === "want" ? "Your watch-next list is open" : "Your watched shelf is waiting"}
          text={tab === "want" ? "Save a film that catches your eye. Future-you will be grateful." : "Mark a film as watched and it will find a home here."}
          action={<Link className="button button-primary" to="/discover"><Compass size={15} /> Explore films</Link>}
        />
      );
    }

    return (
      <div className="movie-grid">
        {list.map((movie) => (
          <div className="list-movie" key={movie.id}>
            <MovieCard movie={movie} />
            <div className="list-card-actions">
              <button onClick={() => setWatched(movie.id, tab === "want" ? "watched" : "want", movie)}>
                {tab === "want" ? <><Check size={14} /> Mark watched</> : <><Eye size={14} /> Move to watch next</>}
              </button>
              <button aria-label={`Remove ${movie.title}`} onClick={() => toggleWatchlist(movie.id, movie)}>
                <X size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="page-content">
      {render_heading()}
      {render_summary()}
      {render_tabs()}
      {render_list()}
    </div>
  );
}
