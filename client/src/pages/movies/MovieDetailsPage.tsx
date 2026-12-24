/*************************************************
 * CineCircle
 * MovieDetailsPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { IMovie } from "../../entities";
import { useStore } from "../../hooks/useStore";
import { useAiContext } from "../../hooks/useAiContext";
import { Poster } from "../../components/views/Poster";
import { Rating } from "../../components/views/Rating";
import { ReviewCard } from "../../components/views/ReviewCard";
import { EmptyState } from "../../components/views/EmptyState";
import { apiConfigured, apiRequest } from "../../api";
import { transformApiMovie } from "../../utils/helpers";
import { CSSProperties, FormEvent, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookmarkCheck, Film, MessageCircle, Plus, Send, Sparkles, Star, X } from "lucide-react";

export function MovieDetailsPage() {
  const { movieId = "" } = useParams();
  const { watchlist, toggleWatchlist, reviews, addReview, findMovie, addMoviesToCatalog } = useStore();
  const { setMovieContext } = useAiContext();
  const localMovie = findMovie(movieId);
  // Capture localMovie in a ref so the effect can read it without re-running
  // every time the catalog is updated (which would cause an infinite fetch loop).
  const localMovieRef = useRef(localMovie);
  localMovieRef.current = localMovie;

  const [reviewOpen, setReviewOpen] = useState(false);
  const [remoteMovie, setRemoteMovie] = useState<IMovie | null>(null);
  const [remoteReviews, setRemoteReviews] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailAttempt, setDetailAttempt] = useState(0);

  useEffect(() => {
    setRemoteMovie(null);
    setRemoteReviews([]);
    // Skip fetch if it's already a local/seeded movie
    if (!apiConfigured) { setDetailLoading(false); return; }

    let active = true;
    // Read the ref so changes to catalogMovies don't re-trigger this effect
    // and cause an infinite fetch loop.
    const snapshot = localMovieRef.current;

    // Always fetch full movie details from the API so we get complete data
    // (genres, overview, director, runtime) even when a summary version
    // already exists in the catalog from a list endpoint.
    const isValidId = /^tt\d+$/.test(movieId) || /^\d+$/.test(movieId);
    if (isValidId) {
      // Only show the loading indicator when there is no catalog entry to show yet.
      if (!snapshot) setDetailLoading(true);
      void apiRequest<any>(`/movies/provider/${movieId}`)
        .then((result) => {
          if (active) {
            const fetched = transformApiMovie(result);
            setRemoteMovie(fetched);
            addMoviesToCatalog([fetched]);
          }
        })
        .catch(() => { /* silently fall back to localMovie if present */ })
        .finally(() => { if (active) setDetailLoading(false); });
    } else if (!snapshot) {
      setDetailLoading(false);
    }

    // Fetch reviews from API (using the OMDb imdbID or numeric TMDB id)
    const resolvedId = snapshot
      ? (snapshot.providerMovieId ?? snapshot.tmdbId ?? movieId)
      : movieId;
    // For OMDB movies the providerMovieId is a string like "tt…"; skip numeric parse for those
    const numericId = /^tt/.test(String(resolvedId)) ? null : Number(resolvedId);
    if (numericId && Number.isFinite(numericId)) {
      void apiRequest<any[]>(`/reviews/movie/${numericId}?limit=50`)
        .then((items) => {
          if (!active) return;
          setRemoteReviews(items.map((item) => {
            const userInfo = item.userId as any;
            const displayName = userInfo?.displayName ?? "Film lover";
            return {
              _id: String(item._id), id: String(item._id),
              userId: { username: userInfo?.username ?? "", displayName },
              movieId: String(snapshot?.id ?? movieId),
              providerMovieId: Number(item.providerMovieId),
              rating: Number(item.rating),
              title: String(item.title ?? ""),
              body: String(item.body ?? ""),
              containsSpoilers: Boolean(item.containsSpoilers),
              spoiler: Boolean(item.containsSpoilers),
              createdAt: "Recently", updatedAt: "Recently",
              user: displayName,
              handle: userInfo?.username ?? "filmlover",
              avatar: (displayName.split(" ").map((p: string) => p[0] ?? "").join("").slice(0, 2) || "CC").toUpperCase(),
            };
          }));
        })
        .catch(() => { /* silently fall back to local reviews */ });
    }

    return () => { active = false; };
  }, [movieId, detailAttempt]);

  // Prefer the freshly-fetched full detail over a catalog summary entry.
  const movie = remoteMovie ?? localMovie;

  // Prime the AI chat with this movie's context so the floating widget
  // gives relevant answers while the user is on this page.
  useEffect(() => {
    if (movie) {
      setMovieContext({
        title: movie.title,
        year: movie.year,
        genres: movie.genres,
        director: movie.director,
        overview: movie.overview,
      });
    }
    return () => { setMovieContext(null); };
  }, [movie?.id]);

  if (!movie) {
    return detailLoading
      ? <div className="profile-loading" role="status">Opening the film card...</div>
      : (
        <EmptyState
          icon={<Film />}
          title="We couldn't find that film"
          text="It may have moved off the shelf, or the movie catalogue is unavailable."
          action={
            <div className="empty-actions">
              <button className="button button-quiet" onClick={() => setDetailAttempt((a) => a + 1)}>Try again</button>
              <Link className="button button-primary" to="/discover">Back to discover</Link>
            </div>
          }
        />
      );
  }

  const localMovieReviews = reviews.filter((r) => r.movieId === movie.id);
  // Merge: use remote reviews but prefer locally-created ones (they have more context)
  const remoteOnlyReviews = remoteReviews.filter(
    (rr) => !localMovieReviews.some((lr) => lr._id === rr._id || lr.id === rr.id)
  );
  const movieReviews = [...localMovieReviews, ...remoteOnlyReviews];
  const isSaved = Boolean(watchlist[movie.id]);
  const communityRating = movieReviews.length
    ? movieReviews.reduce((sum, r) => sum + r.rating, 0) / movieReviews.length
    : movie.rating;

  const render_hero = () => (
    <section className="movie-hero" style={{ "--hero-a": movie.accent, "--hero-b": movie.accent2 } as CSSProperties}>
      <div className="movie-hero-bg"><Poster movie={movie} /></div>
      <div className="movie-hero-content">
        <div className="eyebrow">A FILM FOR YOUR NEXT MOVIE NIGHT</div>
        <h1>{movie.title}<span>({movie.year})</span></h1>
        <div className="movie-hero-meta">
          <Rating value={communityRating} />
          <span>{movieReviews.length + 124} circle ratings</span>
          <i />
          {movie.runtimeDisplay ?? "—"}
          <i />
          {movie.language}
        </div>
        <div className="movie-genres">{movie.genres.map((tag) => <span key={tag}>{tag}</span>)}</div>
        <p>{movie.overview}</p>
        <div className="movie-credits">
          <span>DIRECTED BY <b>{movie.director}</b></span>
          <span>LANGUAGE <b>{movie.language}</b></span>
        </div>
        <div className="movie-hero-actions">
          <button
            className={isSaved ? "button button-following" : "button button-primary"}
            onClick={() => toggleWatchlist(movie.id, movie)}
          >
            {isSaved ? <><BookmarkCheck size={16} /> In your watchlist</> : <><Plus size={16} /> Add to watchlist</>}
          </button>
          <button className="button button-quiet" onClick={() => setReviewOpen(true)}>
            <Star size={15} /> Write a review
          </button>
        </div>
      </div>
    </section>
  );

  const render_reviews = () => (
    <section className="review-section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">FROM YOUR FILM PEOPLE</div>
          <h2>The conversation</h2>
        </div>
        <button className="text-button" onClick={() => setReviewOpen(true)}>Write your review <ArrowLeft size={14} /></button>
      </div>
      <div className="review-list">
        {movieReviews.length
          ? movieReviews.map((review) => <ReviewCard key={review.id} review={review} />)
          : (
            <EmptyState
              icon={<MessageCircle />}
              title="Be the first to leave a note"
              text="Reviews are better when they start with your honest take."
              action={<button className="button button-quiet" onClick={() => setReviewOpen(true)}>Write a review</button>}
            />
          )}
      </div>
    </section>
  );

  const render_facts_aside = () => (
    <aside className="movie-facts">
      <div className="aside-card">
        <div className="aside-title">THE FILM CARD</div>
        <div className="fact-row"><span>Director</span><b>{movie.director}</b></div>
        <div className="fact-row"><span>Released</span><b>{movie.year}</b></div>
        <div className="fact-row"><span>Runtime</span><b>{movie.runtimeDisplay ?? "—"}</b></div>
        <div className="fact-row"><span>Language</span><b>{movie.language}</b></div>
        <div className="fact-row"><span>Circle score</span><b className="fact-rating"><Star size={13} fill="currentColor" /> {communityRating.toFixed(1)} / 5</b></div>
      </div>
      <div className="movie-aside-note">
        <Sparkles size={16} />
        <span>Ratings from film lovers in your circle. Every perspective counts.</span>
      </div>
    </aside>
  );

  return (
    <div className="movie-detail-page">
      <Link to="/discover" className="back-link"><ArrowLeft size={15} /> Back to discovery</Link>
      {render_hero()}
      <div className="movie-bottom-grid">
        {render_reviews()}
        {render_facts_aside()}
      </div>
      {reviewOpen && <ReviewDialog movie={movie} onClose={() => setReviewOpen(false)} addReview={addReview} />}
    </div>
  );
}

function ReviewDialog({
  movie,
  onClose,
  addReview,
}: {
  movie: IMovie;
  onClose: () => void;
  addReview: (r: any) => void;
}) {
  const { toast } = useStore();
  const [rating, setRating] = useState(4);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return;
    addReview({ movieId: movie.id, rating, title: title.trim(), body: body.trim(), spoiler, containsSpoilers: spoiler, providerMovieId: movie.tmdbId });
    toast("Your review is on the reel");
    onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title">
        <div className="modal-head">
          <div>
            <div className="eyebrow">YOUR TAKE, YOUR WORDS</div>
            <h2 id="review-title">Leave a little note.</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close review form"><X size={18} /></button>
        </div>
        <div className="reviewing-film">
          <Poster movie={movie} />
          <span>
            <small>WRITING ABOUT</small>
            <b>{movie.title}</b>
            <span>{movie.year} · {movie.director}</span>
          </span>
        </div>
        <form onSubmit={submit}>
          <label className="field-label">
            YOUR RATING
            <div className="rating-picker">
              {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((value) => (
                <button type="button" key={value} onClick={() => setRating(value)} className={rating >= value ? "selected" : ""} aria-label={`${value} out of 5`}>
                  <Star size={23} fill={rating >= value ? "currentColor" : "none"} />
                </button>
              ))}
              <b>{rating.toFixed(1)}</b>
            </div>
          </label>
          <label className="field-label">
            GIVE IT A TITLE
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="A few words to sum it up" />
          </label>
          <label className="field-label">
            YOUR REVIEW
            <textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1200} placeholder="What stayed with you after the credits?" />
          </label>
          <label className="spoiler-toggle">
            <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
            <span className="custom-check">{spoiler && "✓"}</span>
            <span><b>Contains spoilers</b><small>We'll tuck this away behind a spoiler warning.</small></span>
          </label>
          <div className="modal-footer">
            <span>Only share what you'd tell a friend.</span>
            <button className="button button-primary" disabled={!body.trim()}>
              <Send size={14} /> Publish review
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
