/*************************************************
 * CineCircle
 * ReviewCard.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { IReview } from "../../entities";
import { useStore } from "../../hooks/useStore";
import { Avatar } from "./Avatar";
import { Rating } from "./Rating";

type ReviewCardProps = {
  review: IReview;
};

export function ReviewCard({ review }: ReviewCardProps) {
  const { profile, editReview, deleteReview } = useStore();
  const [isRevealed, setIsRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(review.title ?? "");
  const [body, setBody] = useState(review.body);
  const [rating, setRating] = useState(review.rating);
  const [spoiler, setSpoiler] = useState(review.spoiler);

  const isOwner = profile.handle === review.handle;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return;
    editReview(review.id, { title: title.trim(), body: body.trim(), rating, spoiler });
    setEditing(false);
  };

  const render_head = () => (
    <div className="review-head">
      <Avatar initials={review.avatar} hue={review.handle.length} />
      <div>
        <b>{review.user}</b>
        <span>@{review.handle} · {review.createdAt}</span>
      </div>
      <Rating value={review.rating} small />
      {isOwner && (
        <div className="review-owner-actions">
          <button onClick={() => setEditing((v) => !v)}>{editing ? "Cancel" : "Edit"}</button>
          <button onClick={() => { if (window.confirm("Delete this review?")) deleteReview(review.id); }}>Delete</button>
        </div>
      )}
    </div>
  );

  const render_edit_form = () => (
    <form className="review-edit-form" onSubmit={save}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Review title" aria-label="Review title" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={4000} aria-label="Review text" />
      <label className="review-edit-rating">
        Rating
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((v) => (
            <option key={v} value={v}>{v.toFixed(1)} / 5</option>
          ))}
        </select>
        <span>
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
          {" "}Contains spoilers
        </span>
      </label>
      <button className="button button-primary button-small" disabled={!body.trim()}>Save review</button>
    </form>
  );

  const render_body = () => {
    if (review.spoiler && !isRevealed) {
      return (
        <button className="spoiler-cover" onClick={() => setIsRevealed(true)}>
          <Eye size={16} />
          <span>Contains spoilers</span>
          <small>Tap to reveal</small>
        </button>
      );
    }
    return (
      <>
        {review.title && <h3>{review.title}</h3>}
        <p>{review.body}</p>
        {review.spoiler && (
          <button className="spoiler-hide" onClick={() => setIsRevealed(false)}>
            <EyeOff size={13} /> Hide spoiler
          </button>
        )}
      </>
    );
  };

  return (
    <article className="review-card">
      {render_head()}
      {editing ? render_edit_form() : render_body()}
    </article>
  );
}
