/*************************************************
 * CineCircle
 * PostCard.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { CSSProperties, FormEvent, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart, MessageCircle, MoreHorizontal, Send, ArrowRight } from "lucide-react";
import { IPost, IComment } from "../../entities";
import { useStore } from "../../hooks/useStore";
import { Avatar } from "./Avatar";
import { Rating } from "./Rating";
import { Poster } from "./Poster";

type PostCardProps = {
  post: IPost;
};

export function PostCard({ post }: PostCardProps) {
  const { toggleLike, addComment, editPost, deletePost, profile, postComments, loadComments, findMovie } = useStore();
  const { catalogMovies } = useStore();
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.text);
  const [commentCount, setCommentCount] = useState(post.commentCount ?? post.comments);

  useEffect(() => {
    setCommentCount(post.commentCount ?? post.comments);
  }, [post.commentCount, post.comments]);

  const movie = post.movieId ? (findMovie(post.movieId) ?? catalogMovies.find((m) => m.id === post.movieId)) : undefined;

  const visibleComments: IComment[] = postComments[post.id] ?? [];
  const isOwner = profile.handle === post.handle;

  const submitComment = (event: FormEvent) => {
    event.preventDefault();
    if (!comment.trim()) return;
    addComment(post.id, comment.trim());
    setComment("");
    setCommentCount((c) => c + 1);
    setShowComments(true);
  };

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && visibleComments.length === 0) {
      await loadComments(post.id);
    }
  };

  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    editPost(post.id, draft.trim());
    setEditing(false);
  };

  const render_head = () => (
    <div className="post-head">
      <Link to={`/users/${post.handle}`}>
        <Avatar initials={post.avatar} hue={post.handle.length} />
      </Link>
      <div className="post-author">
        <Link to={`/users/${post.handle}`}>
          <b>{post.user}</b>
          <span>@{post.handle}</span>
        </Link>
        <small>{post.time}</small>
      </div>
      {isOwner && (
        <button className="icon-button subtle post-more" aria-label="Post options" onClick={() => setShowMenu((o) => !o)}>
          <MoreHorizontal size={19} />
        </button>
      )}
      {showMenu && isOwner && (
        <div className="post-menu">
          <button onClick={() => { setDraft(post.text); setEditing(true); setShowMenu(false); }}>Edit post</button>
          <button className="danger-action" onClick={() => { if (window.confirm("Delete this post?")) deletePost(post.id); setShowMenu(false); }}>Delete post</button>
        </div>
      )}
    </div>
  );

  const render_body = () => {
    if (editing) {
      return (
        <form className="edit-post-form" onSubmit={saveEdit}>
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={2000} aria-label="Edit post" />
          <div>
            <button type="button" className="button button-quiet button-small" onClick={() => setEditing(false)}>Cancel</button>
            <button className="button button-primary button-small" disabled={!draft.trim()}>Save changes</button>
          </div>
        </form>
      );
    }
    return <p className="post-text">{post.text}</p>;
  };

  const render_movie_link = () => {
    if (!movie) return null;
    return (
      <Link
        to={`/movies/${movie.id}`}
        className="post-film post-film-feature"
        style={{ "--film-a": movie.accent, "--film-b": movie.accent2 } as CSSProperties}
      >
        <span className="post-film-copy">
          <small>ON THE REEL</small>
          <b>{movie.title}</b>
          <span>{movie.year} · {movie.genres.slice(0, 2).join(" / ")}</span>
          <Rating value={movie.rating} />
        </span>
        <Poster movie={movie} />
        <span className="post-film-action">Explore film <ArrowRight size={14} /></span>
      </Link>
    );
  };

  const render_actions = () => (
    <div className="post-actions">
      <button onClick={() => toggleLike(post.id)} className={post.liked ? "liked" : ""}>
        <Heart size={17} fill={post.liked ? "currentColor" : "none"} />
        {post.likes}
      </button>
      <button onClick={toggleComments}>
        <MessageCircle size={17} />
        {commentCount} <span>replies</span>
      </button>
      <button className="share-action" onClick={() => { void navigator.clipboard?.writeText(`${window.location.origin}/users/${post.handle}`); }}>
        <ArrowRight size={16} /> Share
      </button>
    </div>
  );

  const render_comments = () => {
    if (!showComments) return null;
    return (
      <div className="comments-area">
        {visibleComments.map((item) => (
          <CommentLine key={item.id} comment={item} postId={post.id} />
        ))}
        {visibleComments.length === 0 && <p className="no-comments">Start the conversation.</p>}
        <form className="comment-form" onSubmit={submitComment}>
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add to the conversation..." aria-label="Write a comment" />
          <button className="icon-button" disabled={!comment.trim()} aria-label="Send comment">
            <Send size={15} />
          </button>
        </form>
      </div>
    );
  };

  return (
    <article className="post-card">
      {render_head()}
      {render_body()}
      {render_movie_link()}
      {render_actions()}
      {render_comments()}
    </article>
  );
}

function CommentLine({ comment, postId }: { comment: IComment; postId: string }) {
  const { profile, editComment, deleteComment } = useStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const isOwner = profile.handle === comment.handle;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    editComment(postId, comment.id, draft.trim());
    setEditing(false);
  };

  return (
    <div className="comment-line">
      <Avatar initials={comment.avatar} hue={comment.handle.length} size="small" />
      {editing ? (
        <form className="comment-edit-form" onSubmit={save}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Edit comment" />
          <button className="text-button">Save</button>
          <button type="button" className="text-button" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      ) : (
        <>
          <p><b>{comment.user}</b> {comment.text}</p>
          {isOwner && (
            <div className="comment-actions">
              <button onClick={() => setEditing(true)} aria-label="Edit comment">Edit</button>
              <button onClick={() => { if (window.confirm("Delete this comment?")) deleteComment(postId, comment.id); }} aria-label="Delete comment">Delete</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
