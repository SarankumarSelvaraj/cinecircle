/*************************************************
 * CineCircle
 * ProfilePage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useState } from "react";
import { Link } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { useStore } from "../../hooks/useStore";
import { Avatar } from "../../components/views/Avatar";
import { PostCard } from "../../components/views/PostCard";
import { ReviewCard } from "../../components/views/ReviewCard";
import { MovieCard } from "../../components/views/MovieCard";
import { LanguageSuggestionsSection } from "../../components/views/LanguageSuggestionsSection";

export function ProfilePage() {
  const { profile, posts, reviews, watchlist, catalogMovies } = useStore();
  const [tab, setTab] = useState("Posts");

  const userPosts = posts.filter((p) => p.handle === profile.handle);
  const userReviews = reviews.filter((r) => r.handle === profile.handle);
  const watchedCount = Object.values(watchlist).filter((s) => s === "watched").length;

  const render_watchlist_tab = () => (
    <div className="movie-grid">
      {catalogMovies.filter((m) => watchlist[m.id]).map((movie) => <MovieCard key={movie.id} movie={movie} />)}
    </div>
  );

  const render_cover = () => (
    <div className="profile-cover">
      <span className="profile-cover-orb" />
      <span className="cover-label">A LIFE IN FILM · SINCE 2021</span>
    </div>
  );

  const render_head = () => (
    <div className="profile-head">
      <Avatar initials={profile.avatar} hue={4} size="large" />
      <div className="profile-details">
        <div className="profile-name">
          <div>
            <h1>{profile.name}</h1>
            <span>@{profile.handle}</span>
          </div>
          <Link className="button button-quiet" to="/settings/profile">
            <Settings2 size={15} /> Edit profile
          </Link>
        </div>
        <p>{profile.bio}</p>
        <div className="profile-preferences">
          {profile.favoriteGenres.map((g) => <span key={g}>{g}</span>)}
          {profile.languages.slice(0, 2).map((l) => <span key={l} className="language-tag">{l}</span>)}
        </div>
        <div className="profile-counts">
          <span><b>{watchedCount + 23}</b> films watched</span>
          <span><b>{userReviews.length + 12}</b> reviews</span>
          <span><b>{userPosts.length + 1}</b> stories</span>
          <span><b>128</b> followers</span>
        </div>
      </div>
    </div>
  );

  const render_posts_tab = () => (
    userPosts.length
      ? userPosts.map((post) => <PostCard key={post.id} post={post} />)
      : (
        <div className="profile-empty">
          <span>✳</span>
          <b>Your stories start with a scene.</b>
          <p>Share what stayed with you after the credits.</p>
          <Link className="button button-quiet" to="/">Write your first post</Link>
        </div>
      )
  );

  const render_reviews_tab = () => (
    userReviews.length
      ? userReviews.map((review) => <ReviewCard key={review.id} review={review} />)
      : (
        <div className="profile-empty">
          <span>✳</span>
          <b>Make your first mark.</b>
          <p>Tell your circle what a film meant to you.</p>
          <Link className="button button-quiet" to="/discover">Find a film to review</Link>
        </div>
      )
  );

  const render_for_you_tab = () => (
    <LanguageSuggestionsSection languages={profile.languages} />
  );

  return (
    <div className="page-content">
      {render_cover()}
      {render_head()}
      <div className="profile-content">
        <div className="profile-tabs">
          {["Posts", "Reviews", "Watchlist", "For You"].map((item) => (
            <button key={item} onClick={() => setTab(item)} className={tab === item ? "active" : ""}>{item}</button>
          ))}
        </div>
        {tab === "Posts" && render_posts_tab()}
        {tab === "Reviews" && render_reviews_tab()}
        {tab === "Watchlist" && render_watchlist_tab()}
        {tab === "For You" && render_for_you_tab()}
      </div>
    </div>
  );
}
