/*************************************************
 * CineCircle
 * FeedPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Film, MessageCircle, Plus, Search, Send, Sparkles, TrendingUp, Users } from "lucide-react";
import { useStore } from "../hooks/useStore";
import { Avatar } from "../components/views/Avatar";
import { Poster } from "../components/views/Poster";
import { PostCard } from "../components/views/PostCard";
import { Rating } from "../components/views/Rating";
import { EmptyState } from "../components/views/EmptyState";
import { SpotlightSkeleton } from "../components/views/MovieCardSkeleton";
import { IMovie } from "../entities";
import { movies as fallbackMovies } from "../utils/storeData";
import { apiConfigured, apiRequest } from "../api";
import { transformApiMovie } from "../utils/helpers";

export function FeedPage() {
  const { profile, posts, addPost } = useStore();
  const { addMoviesToCatalog } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"following" | "discover">("following");
  const [draft, setDraft] = useState("");
  const [spotlightMovies, setSpotlightMovies] = useState<IMovie[]>([]);
  const [spotlightLoading, setSpotlightLoading] = useState(true);

  useEffect(() => {
    if (!apiConfigured) { setSpotlightLoading(false); setSpotlightMovies(fallbackMovies.slice(0, 4)); addMoviesToCatalog(fallbackMovies.slice(0, 4)); return; }
    apiRequest<any[]>("/movies/popular")
      .then((items) => {
        const mapped = (Array.isArray(items) ? items : []).slice(0, 4).map(transformApiMovie);
        setSpotlightMovies(mapped);
        addMoviesToCatalog(mapped);
      })
      .catch(() => {
        // Fall back to curated movies so the spotlight isn't empty
        setSpotlightMovies(fallbackMovies.slice(0, 4));
        addMoviesToCatalog(fallbackMovies.slice(0, 4));
      })
      .finally(() => setSpotlightLoading(false));
  }, []);

  const filteredPosts = tab === "following"
    ? posts
    : [...posts].sort((a, b) => b.likes - a.likes);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    addPost(draft.trim());
    setDraft("");
  };

  const render_welcome = () => (
    <div className="welcome-row">
      <div>
        <div className="eyebrow">CINECIRCLE · {greeting.toUpperCase()}</div>
        <h1>Your circle</h1>
        <p>Films, thoughts, and people worth your time.</p>
      </div>
      <Link className="button button-quiet" to="/discover">
        <Search size={16} /> Find a film
      </Link>
    </div>
  );

  const render_story_rail = () => {
    return (
      <section className="story-rail" aria-label="Your circle">
        <Link className="story-item own-story" to="/profile">
          <span className="story-ring">
            <Avatar initials={profile.avatar} hue={4} />
            <i><Plus size={12} /></i>
          </span>
          <span>Your story</span>
        </Link>
      </section>
    );
  };

  const render_composer = () => (
    <form className="composer" onSubmit={submit}>
      <div className="composer-top">
        <Avatar initials={profile.avatar} hue={4} />
        <label className="sr-only" htmlFor="post-composer">Share a thought about a film</label>
        <textarea id="post-composer" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Share a thought, a scene, a feeling..." rows={2} />
      </div>
      <div className="composer-bottom">
        <div>
          <button type="button" className="composer-chip" onClick={() => navigate("/discover")}>
            <Film size={15} /> Find a film
          </button>
          <button type="button" className="composer-chip" onClick={() => setDraft((v) => `${v}${v ? " " : ""}A scene that stayed with me: `)}>
            <Sparkles size={15} /> Add a moment
          </button>
        </div>
        <button className="button button-primary button-small" type="submit" disabled={!draft.trim()}>
          <Send size={14} /> Post
        </button>
      </div>
    </form>
  );

  const render_tabs = () => (
    <div className="feed-toolbar">
      <div>
        <button className={tab === "following" ? "feed-tab active" : "feed-tab"} onClick={() => setTab("following")}>Following</button>
        <button className={tab === "discover" ? "feed-tab active" : "feed-tab"} onClick={() => setTab("discover")}>For you <Sparkles size={13} /></button>
      </div>
    </div>
  );

  const render_posts = () => (
    <div className="post-list">
      {filteredPosts.map((post) => <PostCard key={post.id} post={post} />)}
      {filteredPosts.length === 0 && (
        <EmptyState
          icon={<MessageCircle />}
          title="Your circle is quiet"
          text="Follow a few film lovers and their stories will show up here."
          action={<Link className="button button-primary" to="/community">Find your people</Link>}
        />
      )}
    </div>
  );

  const render_aside = () => {
    const spotlight = spotlightMovies[0];
    const talkList = spotlightMovies.slice(0, 3);

    return (
      <aside className="feed-aside">
        {spotlightLoading ? (
          <section className="aside-card">
            <div className="aside-title">TONIGHT'S PICK</div>
            <SpotlightSkeleton />
          </section>
        ) : spotlight ? (
          <section className="aside-card spotlight-card">
            <div className="aside-title">TONIGHT'S PICK <Sparkles size={14} /></div>
            <Link to={`/movies/${spotlight.id}`} className="spotlight-film">
              <Poster movie={spotlight} />
              <span>
                <small>THE CIRCLE IS WATCHING</small>
                <b>{spotlight.title}</b>
                <span>{spotlight.year}{spotlight.runtimeDisplay ? ` · ${spotlight.runtimeDisplay}` : ""}</span>
                <Rating value={spotlight.rating} small />
              </span>
            </Link>
            <Link className="spotlight-link" to="/discover">Find your next film <ArrowRight size={13} /></Link>
          </section>
        ) : null}

        {talkList.length > 0 && (
          <section className="aside-card">
            <div className="aside-title">CIRCLE TALK <Link to="/trending">See all <ArrowRight size={13} /></Link></div>
            <div className="talk-list">
              {talkList.map((movie, i) => (
                <Link to={`/movies/${movie.id}`} key={movie.id} className="talk-row">
                  <span className="talk-number">0{i + 1}</span>
                  <span>
                    <b>{movie.title}</b>
                    <small>{movie.year}</small>
                  </span>
                  <TrendingUp size={15} />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="aside-card circle-note">
          <div className="circle-note-icon"><Users size={17} /></div>
          <div>
            <b>Stories travel further together.</b>
            <p>Meet people who love the same kind of cinema.</p>
            <Link to="/community">Explore the community <ArrowRight size={13} /></Link>
          </div>
        </section>
      </aside>
    );
  };

  return (
    <div className="feed-layout">
      <section className="feed-main">
        {render_welcome()}
        {render_story_rail()}
        {render_composer()}
        {render_tabs()}
        {render_posts()}
      </section>
      {render_aside()}
    </div>
  );
}
