/*************************************************
 * CineCircle
 * UserPage.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Film, Plus, Users } from "lucide-react";
import { IReview, IPerson } from "../../entities";
import { useStore } from "../../hooks/useStore";
import { Avatar } from "../../components/views/Avatar";
import { ReviewCard } from "../../components/views/ReviewCard";
import { EmptyState } from "../../components/views/EmptyState";
import { people } from "../../utils/storeData";
import { getAvatarInitials } from "../../utils/helpers";
import { apiConfigured, apiRequest } from "../../api";

export function UserPage() {
  const { username = "" } = useParams();
  const seededPerson = people.find((p) => p.handle === username);
  const { following, toggleFollow, reviews: accountReviews } = useStore();

  const [remotePerson, setRemotePerson] = useState<IPerson | null>(null);
  const [remoteReviews, setRemoteReviews] = useState<IReview[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    setRemotePerson(null);
    setRemoteReviews([]);
    if (seededPerson || !apiConfigured) return;
    let active = true;
    setProfileLoading(true);
    void Promise.all([
      apiRequest<any>(`/users/${encodeURIComponent(username)}`),
      apiRequest<any[]>(`/users/${encodeURIComponent(username)}/reviews?limit=30`),
    ])
      .then(([user, reviews]) => {
        const initials = getAvatarInitials(user.displayName);
        if (active) {
          setRemotePerson({
            id: user.username,
            name: user.displayName,
            handle: user.username,
            avatar: initials,
            bio: user.bio,
            followers: user.stats?.followers ?? 0,
            following: user.stats?.following ?? 0,
          });
          setRemoteReviews(reviews.map((item: any) => {
            const author = item.userId as { username?: string; displayName?: string } | undefined;
            const displayName = author?.displayName ?? user.displayName;
            // movieId: use providerMovieId directly as string (works for both OMDB tt-IDs and numeric)
            const movieId = String(item.providerMovieId ?? item.movieId ?? "");
            return {
              _id: String(item._id),
              id: String(item._id),
              userId: { username: author?.username ?? user.username, displayName },
              movieId,
              providerMovieId: item.providerMovieId,
              rating: Number(item.rating),
              title: String(item.title ?? ""),
              body: String(item.body ?? ""),
              containsSpoilers: Boolean(item.containsSpoilers),
              spoiler: Boolean(item.containsSpoilers),
              createdAt: "Recently",
              updatedAt: "Recently",
              user: displayName,
              handle: author?.username ?? user.username,
              avatar: getAvatarInitials(displayName),
            } as IReview;
          }).filter((r) => r.movieId));
        }
      })
      .catch(() => { if (active) setRemotePerson(null); })
      .finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, [username, seededPerson]);

  const person = seededPerson ?? remotePerson;

  if (!person) {
    return profileLoading
      ? <div className="profile-loading" role="status">Finding this film lover...</div>
      : (
        <EmptyState
          icon={<Users />}
          title="This profile is off the map"
          text="Try finding another film lover in the community."
          action={<Link className="button button-primary" to="/community">Meet the community</Link>}
        />
      );
  }

  const isFollowing = following.includes(person.handle);
  const relatedReviews = seededPerson
    ? accountReviews.filter((r) => r.handle === person.handle)
    : remoteReviews;

  const render_cover = () => (
    <div className="profile-cover other-cover">
      <span className="profile-cover-orb" />
      <span className="cover-label">A LIFE IN FILM · MEMBER</span>
    </div>
  );

  const render_head = () => (
    <div className="profile-head">
      <Avatar initials={person.avatar} hue={person.handle.length} size="large" />
      <div className="profile-details">
        <div className="profile-name">
          <div>
            <h1>{person.name}</h1>
            <span>@{person.handle}</span>
          </div>
          <button
            className={`button ${isFollowing ? "button-following" : "button-primary"}`}
            onClick={() => toggleFollow(person.handle)}
          >
            {isFollowing ? <><Check size={15} /> Following</> : <><Plus size={15} /> Follow</>}
          </button>
        </div>
        <p>{person.bio}</p>
        <div className="profile-counts">
          <span><b>{person.followers}</b> followers</span>
          <span><b>{relatedReviews.length + 18}</b> reviews</span>
        </div>
      </div>
    </div>
  );

  const render_reviews = () => (
    <div className="profile-content">
      <div className="section-heading">
        <div>
          <div className="eyebrow">A FEW NOTES FROM {person.name.split(" ")[0].toUpperCase()}</div>
          <h2>Reviews</h2>
        </div>
      </div>
      {relatedReviews.length
        ? relatedReviews.map((review) => <ReviewCard key={review.id} review={review} />)
        : (
          <EmptyState
            icon={<Film />}
            title="Their reel is still loading"
            text="Check back soon for more thoughts from this film lover."
          />
        )}
    </div>
  );

  return (
    <div className="page-content">
      {render_cover()}
      {render_head()}
      {render_reviews()}
    </div>
  );
}
