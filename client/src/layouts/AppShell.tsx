/*************************************************
 * CineCircle
 * AppShell.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { FormEvent, useState, useEffect } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  Bookmark, Clapperboard, Compass, Home, MoreHorizontal, Plus,
  Search, Settings2, Sparkles, TrendingUp, Users, ArrowRight, LogOut,
} from "lucide-react";
import { useStore } from "../hooks/useStore";
import { useAiContext } from "../hooks/useAiContext";
import { Avatar } from "../components/views/Avatar";
import { AiChat } from "../components/views/AiChat";
import { FeedPage } from "../pages/FeedPage";
import { AuthPage } from "../pages/auth/AuthPage";
import { DiscoverPage } from "../pages/movies/DiscoverPage";
import { TrendingPage } from "../pages/movies/TrendingPage";
import { CommunityPage } from "../pages/community/CommunityPage";
import { WatchlistPage } from "../pages/watchlist/WatchlistPage";
import { ProfilePage } from "../pages/profile/ProfilePage";
import { ProfileSettingsPage } from "../pages/profile/ProfileSettingsPage";
import { AboutPage } from "../pages/AboutPage";
import { MovieDetailsPage } from "../pages/movies/MovieDetailsPage";
import { UserPage } from "../pages/community/UserPage";

const navItems = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/discover", label: "Discover", icon: Compass },
  { to: "/trending", label: "Trending", icon: TrendingUp },
  { to: "/community", label: "Community", icon: Users },
  { to: "/watchlist", label: "Watchlist", icon: Bookmark },
];

/** Routes that are only accessible to signed-in users */
function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { authUser } = useStore();
  const location = useLocation();
  if (!authUser) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return children;
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, watchlist, authUser, signOut } = useStore();
  const { movieContext } = useAiContext();
  const [searchValue, setSearchValue] = useState("");

  // Routes that render without the shell chrome (sidebar, topbar, mobile nav)
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/discover?q=${encodeURIComponent(searchValue)}`);
  };

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>("#global-film-search")?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const render_routes = () => (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/movies/:movieId" element={<MovieDetailsPage />} />
      <Route path="/users/:username" element={<UserPage />} />
      <Route path="/discover" element={<DiscoverPage />} />
      <Route path="/trending" element={<TrendingPage />} />
      <Route path="/community" element={<CommunityPage />} />

      {/* Protected routes — redirect to /login if not signed in */}
      <Route path="/" element={<ProtectedRoute><FeedPage /></ProtectedRoute>} />
      <Route path="/watchlist" element={<ProtectedRoute><WatchlistPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/settings/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />
      <Route path="/settings/account" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/discover" replace />} />
    </Routes>
  );

  // Auth pages render standalone — no shell chrome
  if (isAuthPage) {
    return (
      <div className="app-shell">
        <main className="auth-frame">
          {render_routes()}
        </main>
      </div>
    );
  }

  const render_topbar = () => (
    <header className="topbar">
      <Link to={authUser ? "/" : "/discover"} className="brand">
        <span className="brand-mark"><Clapperboard size={19} /></span>
        <span>cine<span>circle</span></span>
      </Link>
      <form className="top-search" onSubmit={onSearch}>
        <Search size={16} />
        <input
          id="global-film-search"
          aria-label="Search films"
          placeholder="Search films, people, reviews..."
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
        />
        <kbd>⌘ K</kbd>
      </form>
      <div className="top-actions">
        {authUser ? (
          <>
            <button
              className="icon-button"
              aria-label="Sign out"
              title="Sign out"
              onClick={async () => { await signOut(); navigate("/login"); }}
            >
              <LogOut size={18} />
            </button>
            <button className="icon-button" aria-label="Profile settings" onClick={() => navigate("/settings/profile")}>
              <Settings2 size={18} />
            </button>
            <Link className="avatar avatar-current" to="/profile" title="Your profile">{profile.avatar}</Link>
          </>
        ) : (
          <>
            <Link className="top-login" to="/login">Log in</Link>
            <Link className="button button-primary top-join" to="/register">Join the circle</Link>
          </>
        )}
      </div>
    </header>
  );

  const render_sidebar = () => (
    <aside className="sidebar">
      <div className="side-section">
        <div className="side-label">YOUR SPACE</div>
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
            {label === "Watchlist" && authUser && (
              <small className="nav-count">{Object.keys(watchlist).length}</small>
            )}
          </NavLink>
        ))}
      </div>
      <div className="sidebar-divider" />
      <div className="side-section">
        <div className="side-label">
          YOUR CIRCLE{" "}
          <button className="tiny-add" aria-label="Find people" onClick={() => navigate("/community")}>
            <Plus size={14} />
          </button>
        </div>
        <Link to="/community" className="circle-person">
          <Avatar initials="CC" hue={0} />
          <span>Find people</span>
        </Link>
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-prompt">
          <Sparkles size={17} />
          <p>Good stories are better shared.</p>
          <span>Find your film people.</span>
          <Link to="/community">Explore circle <ArrowRight size={13} /></Link>
        </div>
        {authUser ? (
          <button className="account-row" onClick={() => navigate("/settings/profile")}>
            <Avatar initials={profile.avatar} hue={4} />
            <span>
              <b>{profile.name}</b>
              <small>@{profile.handle}</small>
            </span>
            <MoreHorizontal size={18} />
          </button>
        ) : (
          <div className="sidebar-auth-cta">
            <Link className="button button-primary" to="/register">Join the circle</Link>
            <Link className="button button-quiet" to="/login">Log in</Link>
          </div>
        )}
      </div>
    </aside>
  );

  const render_mobile_nav = () => (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navItems.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => isActive ? "mobile-link active" : "mobile-link"}
        >
          <Icon size={19} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="app-shell">
      {render_topbar()}
      <div className="main-frame">
        {render_sidebar()}
        <main className="page-area" key={location.pathname}>
          {render_routes()}
        </main>
        <footer className="app-footer">
          <span>Movie data provided by <a href="https://www.omdbapi.com" target="_blank" rel="noreferrer">OMDb API</a>.</span>
          <Link to="/about">About &amp; credits <ArrowRight size={12} /></Link>
        </footer>
      </div>
      {render_mobile_nav()}
      {/* AI Chat widget — floating, available on every page */}
      <AiChat movieContext={movieContext ?? undefined} />
    </div>
  );
}
