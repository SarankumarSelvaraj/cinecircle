/*************************************************
 * CineCircle
 * AuthPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Clapperboard, Eye, EyeOff, LogIn, Sparkles, UserPlus } from "lucide-react";
import { useStore } from "../../hooks/useStore";
import { Poster } from "../../components/views/Poster";
import { movies } from "../../utils/storeData";
import { apiConfigured } from "../../api";

type AuthPageProps = {
  mode: "login" | "register";
};

export function AuthPage({ mode }: AuthPageProps) {
  const { signIn, signUp, authUser } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const nextUrl = new URLSearchParams(location.search).get("next") ?? "/";

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (authUser) return <Navigate to={nextUrl} replace />;

  const isRegister = mode === "register";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!apiConfigured) return;
    setBusy(true);
    setError("");
    try {
      if (isRegister) await signUp(name, username, email, password);
      else await signIn(email, password);
      navigate(nextUrl, { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn't complete that request.");
    } finally {
      setBusy(false);
    }
  };

  const render_art = () => (
    <div className="auth-art">
      <span className="auth-art-ring" />
      <span className="auth-art-orb" />
      <div className="auth-art-copy">
        <span className="eyebrow">A SPACE FOR THE STORIES THAT STAY</span>
        <h1>Find your<br />film people.</h1>
        <p>Discover something new. Share what moved you. Make every movie night a little more meaningful.</p>
        <div className="auth-film-strip">
          <Poster movie={movies[0]} />
          <Poster movie={movies[3]} />
          <Poster movie={movies[7]} />
        </div>
        <span className="auth-art-caption">MADE FOR EVERY KIND OF CINEMA</span>
      </div>
    </div>
  );

  const render_form = () => {
    if (!apiConfigured) {
      return (
        <div className="auth-demo-note">
          <Sparkles size={17} />
          <b>You're already in.</b>
          <span>This workspace is running in demo mode. Your watchlist, reviews, and posts are saved in this browser. Configure the API to create a secure account.</span>
          <Link className="button button-quiet" to="/">Continue exploring <ArrowRight size={14} /></Link>
        </div>
      );
    }

    return (
      <form onSubmit={submit} className="auth-form">
        {isRegister && (
          <>
            <label className="field-label">
              DISPLAY NAME
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={50} required placeholder="How should we call you?" />
            </label>
            <label className="field-label">
              USERNAME
              <div className="username-field">
                <span>@</span>
                <input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} autoComplete="username" minLength={3} maxLength={24} required placeholder="yourfilmname" />
              </div>
            </label>
          </>
        )}
        <label className="field-label">
          EMAIL
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} required placeholder="you@example.com" />
        </label>
        <label className="field-label">
          PASSWORD
          <div className="password-field">
            <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : 1} maxLength={128} required placeholder={isRegister ? "At least 8 characters" : "Your password"} />
            <button type="button" className="password-eye" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </label>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="button button-primary auth-submit" disabled={busy}>
          {busy ? "One moment..." : (
            <>{isRegister ? <UserPlus size={15} /> : <LogIn size={15} />}{isRegister ? "Create account" : "Log in"}</>
          )}
        </button>
        <div className="auth-switch">
          {isRegister ? "Already a member?" : "New to CineCircle?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link>
        </div>
      </form>
    );
  };

  return (
    <div className="auth-page">
      {render_art()}
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="brand auth-brand">
            <span className="brand-mark"><Clapperboard size={19} /></span>
            <span>cine<span>circle</span></span>
          </div>
          <div className="eyebrow">{isRegister ? "YOUR NEXT CHAPTER STARTS HERE" : "GOOD TO SEE YOU AGAIN"}</div>
          <h2>{isRegister ? "Join the circle." : "Welcome back."}</h2>
          <p>{isRegister ? "Create your account and find your film people." : "Pick up where your last movie night left off."}</p>
          {render_form()}
        </div>
        <div className="auth-footer">By continuing, you agree to keep the conversation kind and the spoilers marked.</div>
      </section>
    </div>
  );
}
