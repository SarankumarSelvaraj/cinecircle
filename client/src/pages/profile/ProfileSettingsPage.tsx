/*************************************************
 * CineCircle
 * ProfileSettingsPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, LogOut } from "lucide-react";
import { useStore } from "../../hooks/useStore";
import { Avatar } from "../../components/views/Avatar";
import { IProfile } from "../../entities";

export function ProfileSettingsPage() {
  const { profile, saveProfile, toast, authUser, signOut } = useStore();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<IProfile>({ ...profile });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    saveProfile(draft);
    toast("Your profile has been updated");
  };

  const render_avatar_row = () => (
    <div className="settings-avatar-row">
      <Avatar initials={draft.avatar} hue={4} size="large" />
      <div>
        <b>Your profile picture</b>
        <span>Pick two initials for your circle avatar.</span>
      </div>
      <input
        className="initials-input"
        aria-label="Avatar initials"
        maxLength={2}
        value={draft.avatar}
        onChange={(e) => setDraft({ ...draft, avatar: e.target.value.toUpperCase() })}
      />
    </div>
  );

  const render_genre_picker = () => (
    <div className="field-label">
      FAVORITE GENRES
      <div className="tag-picker">
        {["Drama", "Romance", "Sci-Fi", "Indie", "Comedy", "Thriller", "Classic", "Documentary"].map((item) => (
          <button
            type="button"
            key={item}
            className={draft.favoriteGenres.includes(item) ? "selected" : ""}
            onClick={() => setDraft({
              ...draft,
              favoriteGenres: draft.favoriteGenres.includes(item)
                ? draft.favoriteGenres.filter((t) => t !== item)
                : [...draft.favoriteGenres, item],
            })}
          >
            {draft.favoriteGenres.includes(item) && <Check size={12} />}
            {item}
          </button>
        ))}
      </div>
    </div>
  );

  const render_language_picker = () => (
    <div className="field-label">
      LANGUAGES YOU LOVE
      <div className="tag-picker">
        {["English", "Tamil", "Telugu", "Hindi", "Malayalam", "Korean", "Japanese", "French"].map((item) => (
          <button
            type="button"
            key={item}
            className={draft.languages.includes(item) ? "selected" : ""}
            onClick={() => setDraft({
              ...draft,
              languages: draft.languages.includes(item)
                ? draft.languages.filter((t) => t !== item)
                : [...draft.languages, item],
            })}
          >
            {draft.languages.includes(item) && <Check size={12} />}
            {item}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="page-content settings-page">
      <Link to="/profile" className="back-link"><ArrowLeft size={15} /> Back to profile</Link>
      <div className="page-heading">
        <div>
          <div className="eyebrow">MAKE YOURSELF AT HOME</div>
          <h1>Your profile.</h1>
          <p>A few details help your film people find you.</p>
        </div>
      </div>
      <form className="settings-card" onSubmit={submit}>
        {render_avatar_row()}
        <label className="field-label">
          DISPLAY NAME
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={50} required />
        </label>
        <label className="field-label">
          USERNAME
          <div className="username-field">
            <span>@</span>
            <input value={draft.handle} onChange={(e) => setDraft({ ...draft, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} maxLength={24} required />
          </div>
        </label>
        <label className="field-label">
          A LITTLE ABOUT YOU
          <textarea rows={3} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} maxLength={180} placeholder="What kind of stories stay with you?" />
          <small>{draft.bio.length}/180</small>
        </label>
        {render_genre_picker()}
        {render_language_picker()}
        <div className="settings-footer">
          <span>{authUser ? "Changes are saved to your account." : "Changes are saved in this demo space."}</span>
          <div>
            {authUser && (
              <button className="button button-quiet" type="button" onClick={() => { void signOut().then(() => navigate("/")); }}>
                <LogOut size={14} /> Sign out
              </button>
            )}
            <button className="button button-primary">
              <Check size={15} /> Save changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
