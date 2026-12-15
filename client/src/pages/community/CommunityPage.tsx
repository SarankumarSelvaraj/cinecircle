/*************************************************
 * CineCircle
 * CommunityPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Compass, Plus, Sparkles, Users } from "lucide-react";
import { useStore } from "../../hooks/useStore";
import { Avatar } from "../../components/views/Avatar";
import { EmptyState } from "../../components/views/EmptyState";
import { IPerson } from "../../entities";
import { people } from "../../utils/storeData";
import { apiRequest } from "../../api";
import { getAvatarInitials } from "../../utils/helpers";

export function CommunityPage() {
  const { following, toggleFollow, authUser } = useStore();
  const [suggestedPeople, setSuggestedPeople] = useState<IPerson[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  useEffect(() => {
    if (!authUser) { setSuggestedPeople([]); return; }
    let active = true;
    setSuggestionsLoading(true);
    void apiRequest<Array<{ username: string; displayName: string; bio: string; favoriteGenres: number[] }>>("/users/suggested?limit=18")
      .then((items) => {
        if (active) setSuggestedPeople(items.map((item) => ({
          id: item.username,
          name: item.displayName,
          handle: item.username,
          avatar: getAvatarInitials(item.displayName),
          bio: item.bio,
          followers: 0,
          following: 0,
        })));
      })
      .catch(() => { if (active) setSuggestedPeople([]); })
      .finally(() => { if (active) setSuggestionsLoading(false); });
    return () => { active = false; };
  }, [authUser]);

  const visiblePeople = authUser ? suggestedPeople : people;

  const render_heading = () => (
    <div className="page-heading">
      <div>
        <div className="eyebrow">PEOPLE WHO GET IT</div>
        <h1>Find your film people.</h1>
        <p>Follow curious viewers, thoughtful reviewers, and fellow regional-cinema fans.</p>
      </div>
      <div className="member-count">
        <Users size={15} /> {authUser ? "Your community" : "2,408 film lovers"}
      </div>
    </div>
  );

  const render_feature_banner = () => (
    <div className="community-feature">
      <div className="community-avatars">
        <Avatar initials="RN" hue={1} />
        <Avatar initials="KI" hue={2} />
        <Avatar initials="DS" hue={3} />
        <Avatar initials="AR" hue={4} />
      </div>
      <div>
        <b>Your circle is where the good conversations happen.</b>
        <span>Follow people whose taste makes you curious.</span>
      </div>
      <Compass size={23} />
    </div>
  );

  const render_people_grid = () => {
    if (suggestionsLoading) {
      return <div className="profile-loading" role="status">Finding your kind of film people...</div>;
    }

    if (!visiblePeople.length) {
      return (
        <EmptyState
          icon={<Users />}
          title="Your community is just getting started"
          text="Invite a few film lovers to join CineCircle, then find them here."
          action={!authUser ? <Link className="button button-quiet" to="/register">Create your account</Link> : undefined}
        />
      );
    }

    return (
      <div className="people-grid">
        {visiblePeople.map((person, index) => {
          const isFollowing = following.includes(person.handle);
          return (
            <article className="person-card" key={person.handle}>
              <div className={`person-cover cover-${index % 6}`}>
                <span className="cover-orb" />
                <small>FILM PEOPLE · #{String(index + 1).padStart(2, "0")}</small>
              </div>
              <div className="person-main">
                <Avatar initials={person.avatar} hue={index + 1} size="large" />
                <div className="person-title">
                  <b>{person.name}</b>
                  <span>@{person.handle}</span>
                </div>
                <p>{person.bio}</p>
                <div className="person-stats">
                  <span><b>{person.followers || "—"}</b> followers</span>
                </div>
                <button
                  className={`button ${isFollowing ? "button-following" : "button-primary"}`}
                  onClick={() => toggleFollow(person.handle)}
                >
                  {isFollowing ? <><Check size={15} /> Following</> : <><Plus size={15} /> Follow</>}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="page-content">
      {render_heading()}
      {render_feature_banner()}
      <div className="section-heading">
        <div>
          <h2>People to know</h2>
          <span>Based on films and languages you enjoy.</span>
        </div>
        <button className="filter-chip"><Sparkles size={14} /> For you <ChevronDown size={13} /></button>
      </div>
      {render_people_grid()}
    </div>
  );
}
