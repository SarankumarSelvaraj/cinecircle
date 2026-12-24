/*************************************************
 * CineCircle
 * App.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useEffect, useMemo, useState } from "react";
import { StoreContext, StoreContextValue } from "./hooks/useStore";
import { AiContext, AiMovieContext } from "./hooks/useAiContext";
import { AppShell } from "./layouts/AppShell";
import { IMovie, IReview, IPost, IComment, IProfile, IUser } from "./entities";
import { movies, seedReviews, seedPosts, seedComments } from "./utils/storeData";
import { genreIds, genreNames, languageCodes, languageNames, transformApiMovie, getAvatarInitials } from "./utils/helpers";
import { apiConfigured, apiRequest, restoreSession, setAccessToken } from "./api";
import { KEYS } from "./configs";

// Bump this version string whenever the localStorage data shape changes.
// Any stored value from a prior version will be discarded and re-seeded.
const STORAGE_VERSION = "v2";
const STORAGE_VERSION_KEY = "cinecircle:storageVersion";

function clearStaleStorage() {
  const stored = localStorage.getItem(STORAGE_VERSION_KEY);
  if (stored !== STORAGE_VERSION) {
    Object.values(KEYS.localStorage).forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);
  }
}

// Run once at module evaluation time so state initializers always get clean data.
clearStaleStorage();

function useLocalStorageState<T>(key: string, initial: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }, [key, value]);
  return [value, setValue];
}

const initialProfile: IProfile = {
  name: "Maya Chen",
  handle: "mayaseesmovies",
  bio: "Currently watching my way through the Sight & Sound list. Always up for a double feature.",
  avatar: "MC",
  favoriteGenres: ["Drama", "Sci-Fi", "Indie"],
  languages: ["English", "Korean", "Japanese"],
};

export function App() {
  const [watchlist, setWatchlist] = useLocalStorageState<Record<string, "want" | "watched">>(
    KEYS.localStorage.watchlist,
    { "past-lives": "watched", "dune-two": "want", "perfect-days": "want" }
  );
  const [reviews, setReviews] = useLocalStorageState<IReview[]>(KEYS.localStorage.reviews, seedReviews);
  const [posts, setPosts] = useLocalStorageState<IPost[]>(KEYS.localStorage.posts, seedPosts);
  const [following, setFollowing] = useLocalStorageState<string[]>(KEYS.localStorage.following, ["rheareadsframes", "framesbykarthik"]);
  const [profile, setProfile] = useLocalStorageState<IProfile>(KEYS.localStorage.profile, initialProfile);
  const [authUser, setAuthUser] = useState<IUser | null>(null);
  const [watchlistIds, setWatchlistIds] = useState<Record<string, string>>({});
  // Start catalog with the seed movies so every page has something to show immediately.
  // Boot-time API fetch (below) will replace/expand this with real data.
  const [catalogMovies, setCatalogMovies] = useState<IMovie[]>([...movies]);
  const [postComments, setPostComments] = useState<Record<string, IComment[]>>({
    p1: seedComments.filter((c) => c.postId === "p1"),
    p2: seedComments.filter((c) => c.postId === "p2"),
  });
  const [toastMessage, setToastMessage] = useState("");
  const [aiMovieContext, setAiMovieContext] = useState<AiMovieContext | null>(null);

  const toast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(""), 2500);
  };

  // ── Shared catalog helpers ──────────────────────────────────────────────────
  /**
   * Merge new movies into catalogMovies, deduplicating by id.
   * Pages call this after their own fetches so the whole app benefits.
   */
  const addMoviesToCatalog = (incoming: IMovie[]) => {
    if (!incoming.length) return;
    setCatalogMovies((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const novel = incoming.filter((m) => !existingIds.has(m.id));
      return novel.length ? [...prev, ...novel] : prev;
    });
  };

  // ── Boot-time movie catalog load ────────────────────────────────────────────
  // Fetch popular + trending as soon as the app starts so every page has real
  // movie data before any user interaction. Auth is not required.
  useEffect(() => {
    if (!apiConfigured) return;
    let active = true;
    Promise.all([
      apiRequest<any[]>("/movies/popular").catch(() => []),
      apiRequest<any[]>("/movies/trending").catch(() => []),
    ]).then(([popular, trending]) => {
      if (!active) return;
      const fetched = [
        ...(Array.isArray(popular) ? popular : []),
        ...(Array.isArray(trending) ? trending : []),
      ].map(transformApiMovie);
      if (fetched.length) {
        // Replace seeds entirely with real API movies once they arrive
        setCatalogMovies((prev) => {
          const existingIds = new Set(fetched.map((m) => m.id));
          // Keep anything already added that isn't in the new batch (e.g. watchlist extras)
          const extras = prev.filter((m) => !existingIds.has(m.id) && !movies.some((s) => s.id === m.id));
          return [...fetched, ...extras];
        });
      }
    });
    return () => { active = false; };
  }, []);

  const hydrateAccount = async (user: any) => {
    setAuthUser(user as IUser);
    const nextProfile: IProfile = {
      ...profile,
      name: user.displayName,
      handle: user.username,
      bio: user.bio ?? "",
      avatar: getAvatarInitials(user.displayName),
      favoriteGenres: (user.favoriteGenres as number[]).map((id) => genreNames[id]).filter(Boolean) as string[],
      languages: (user.preferredLanguages as string[]).map((code) => languageNames[code] ?? code),
    };
    setProfile(nextProfile);

    const toLocalMovieId = (providerMovieId: number) =>
      catalogMovies.find((m) => m.tmdbId === providerMovieId)?.id ?? String(providerMovieId);

    const [savedItems, savedReviews, savedPosts, savedFollowing] = await Promise.all([
      apiRequest<any[]>("/watchlist?limit=50").catch(() => []),
      apiRequest<any[]>(`/users/${encodeURIComponent(user.username)}/reviews?limit=50`).catch(() => []),
      apiRequest<any[]>("/posts/feed/following?limit=30").catch(() => []),
      apiRequest<any[]>(`/users/${encodeURIComponent(user.username)}/following?limit=50`).catch(() => []),
    ]);

    const mappedWatchlist: Record<string, "want" | "watched"> = {};
    const mappedIds: Record<string, string> = {};
    savedItems.forEach((item: any) => {
      const localId = toLocalMovieId(item.providerMovieId);
      mappedWatchlist[localId] = item.status === "WATCHED" ? "watched" : "want";
      mappedIds[localId] = item._id;
    });
    setWatchlist(mappedWatchlist);
    setWatchlistIds(mappedIds);

    const missingIds = [...new Set(
      savedItems.map((i: any) => i.providerMovieId).filter(
        (id: number) => Number.isInteger(id) && id > 0 && !catalogMovies.some((m) => m.tmdbId === id)
      )
    )].slice(0, 20) as number[];

    const extraMovies = await Promise.all(
      missingIds.map((id) => apiRequest<any>(`/movies/provider/${id}`).then(transformApiMovie).catch(() => null))
    );
    addMoviesToCatalog(extraMovies.filter((m): m is IMovie => Boolean(m)));

    setReviews(savedReviews.map((item: any) => {
      const userInfo = item.userId as any;
      const displayName = userInfo?.displayName ?? user.displayName;
      const providerMovieId = Number(item.providerMovieId);
      return {
        _id: String(item._id), id: String(item._id),
        userId: { username: userInfo?.username ?? user.username, displayName },
        movieId: providerMovieId > 0 ? toLocalMovieId(providerMovieId) : "",
        providerMovieId,
        rating: Number(item.rating), title: String(item.title ?? ""),
        body: String(item.body ?? ""), containsSpoilers: Boolean(item.containsSpoilers),
        spoiler: Boolean(item.containsSpoilers), createdAt: "Recently", updatedAt: "Recently",
        user: displayName, handle: userInfo?.username ?? user.username,
        avatar: getAvatarInitials(displayName),
      } as IReview;
    }).filter((r) => r.movieId));

    if (savedPosts.length) {
      setPosts(savedPosts.map((item: any) => {
        const author = item.author ?? {};
        const authorName = author.displayName ?? "Film lover";
        const providerMovieId = Number(item.providerMovieId);
        return {
          _id: String(item._id ?? item.id), id: String(item._id ?? item.id),
          authorId: author.username ?? "filmlover",
          author: { username: author.username ?? "filmlover", displayName: authorName },
          text: String(item.text ?? ""),
          movieId: providerMovieId > 0 ? toLocalMovieId(providerMovieId) : undefined,
          visibility: "PUBLIC" as const, likes: Number(item.likes ?? 0),
          liked: Boolean(item.liked), comments: Number(item.comments ?? 0),
          commentCount: Number(item.comments ?? 0),
          createdAt: "Recently", updatedAt: "Recently",
          user: authorName, handle: author.username ?? "filmlover",
          avatar: getAvatarInitials(authorName), time: "Recently",
        } as IPost;
      }));
    } else {
      setPosts([]);
    }

    setFollowing(savedFollowing.map((item: any) => item.username));
  };

  useEffect(() => {
    if (!apiConfigured) return;
    let active = true;
    void restoreSession()
      .then((user) => { if (active) return hydrateAccount(user); })
      .catch(() => { setAccessToken(null); });
    return () => { active = false; };
  }, []);

  const signIn = async (email: string, password: string) => {
    const result = await apiRequest<{ user: any; accessToken: string }>("/auth/login", {
      method: "POST", body: JSON.stringify({ email, password }),
    });
    setAccessToken(result.accessToken);
    await hydrateAccount(result.user);
  };

  const signUp = async (displayName: string, username: string, email: string, password: string) => {
    const result = await apiRequest<{ user: any; accessToken: string }>("/auth/register", {
      method: "POST", body: JSON.stringify({ displayName, username, email, password }),
    });
    setAccessToken(result.accessToken);
    await hydrateAccount(result.user);
  };

  const signOut = async () => {
    try { await apiRequest("/auth/logout", { method: "POST" }); } finally {
      setAccessToken(null); setAuthUser(null); setWatchlistIds({});
      // Reset to seed movies on sign-out so the app still has content
      setCatalogMovies([...movies]); setWatchlist({}); setReviews([]); setPosts([]); setFollowing([]);
    }
  };

  const store = useMemo<StoreContextValue>(() => ({
    watchlist,
    reviews,
    posts,
    postComments,
    catalogMovies,
    following,
    profile,
    authUser,
    findMovie: (id: string) => catalogMovies.find((m) => m.id === id),
    addMoviesToCatalog,
    toast,
    signIn,
    signUp,
    signOut,

    toggleWatchlist: (movieId, suppliedMovie) => {
      const wasSaved = Boolean(watchlist[movieId]);
      const movie = suppliedMovie ?? catalogMovies.find((m) => m.id === movieId);
      const providerMovieId = movie?.tmdbId ?? Number(movieId);
      if (movie && !catalogMovies.some((m) => m.id === movie.id)) {
        addMoviesToCatalog([movie]);
      }
      if (wasSaved) {
        const prev = watchlist[movieId];
        const next = { ...watchlist }; delete next[movieId]; setWatchlist(next);
        const savedId = watchlistIds[movieId];
        if (authUser && savedId) {
          void apiRequest(`/watchlist/${savedId}`, { method: "DELETE" })
            .catch((e: Error) => { if (prev) setWatchlist((c) => ({ ...c, [movieId]: prev })); toast(e.message); });
        }
        toast("Removed from your watchlist"); return;
      }
      setWatchlist({ ...watchlist, [movieId]: "want" });
      if (authUser && Number.isInteger(providerMovieId) && providerMovieId > 0) {
        void apiRequest<{ _id: string }>("/watchlist", { method: "POST", body: JSON.stringify({ providerMovieId, status: "WANT_TO_WATCH" }) })
          .then((item) => setWatchlistIds((c) => ({ ...c, [movieId]: item._id })))
          .catch((e: Error) => { setWatchlist((c) => { const n = { ...c }; delete n[movieId]; return n; }); toast(e.message); });
      }
      toast("Added to your watchlist");
    },

    setWatched: (movieId, status, suppliedMovie) => {
      const prev = watchlist[movieId];
      setWatchlist((c) => ({ ...c, [movieId]: status }));
      const movie = suppliedMovie ?? catalogMovies.find((m) => m.id === movieId);
      const providerMovieId = movie?.tmdbId ?? Number(movieId);
      if (authUser && Number.isInteger(providerMovieId) && providerMovieId > 0) {
        void apiRequest<{ _id: string }>("/watchlist", { method: "POST", body: JSON.stringify({ providerMovieId, status: status === "watched" ? "WATCHED" : "WANT_TO_WATCH" }) })
          .then((item) => setWatchlistIds((c) => ({ ...c, [movieId]: item._id })))
          .catch((e: Error) => {
            if (prev) setWatchlist((c) => ({ ...c, [movieId]: prev }));
            else setWatchlist((c) => { const n = { ...c }; delete n[movieId]; return n; });
            toast(e.message);
          });
      }
    },

    addReview: (review) => {
      const localReview: IReview = {
        ...review as any, _id: crypto.randomUUID(), id: crypto.randomUUID(),
        user: profile.name, handle: profile.handle, avatar: profile.avatar,
        createdAt: "Just now", updatedAt: "Just now",
      };
      setReviews((c) => [localReview, ...c]);
      const movie = catalogMovies.find((m) => m.id === review.movieId);
      const providerMovieId = movie?.tmdbId ?? Number(review.movieId);
      if (authUser && Number.isInteger(providerMovieId) && providerMovieId > 0) {
        void apiRequest("/reviews", { method: "POST", body: JSON.stringify({ providerMovieId, rating: review.rating, title: (review as any).title, body: review.body, containsSpoilers: review.containsSpoilers }) })
          .catch((e: Error) => { setReviews((c) => c.filter((r) => r.id !== localReview.id)); toast(e.message); });
      }
    },

    editReview: (reviewId, data) => {
      const original = reviews.find((r) => r.id === reviewId);
      setReviews((c) => c.map((r) => r.id === reviewId ? { ...r, ...data } : r));
      if (authUser && /^[0-9a-f]{24}$/i.test(reviewId)) {
        void apiRequest(`/reviews/${reviewId}`, { method: "PATCH", body: JSON.stringify({ rating: data.rating, title: data.title, body: data.body, containsSpoilers: data.spoiler }) })
          .catch((e: Error) => { if (original) setReviews((c) => c.map((r) => r.id === reviewId ? original : r)); toast(e.message); });
      }
    },

    deleteReview: (reviewId) => {
      const original = reviews.find((r) => r.id === reviewId);
      setReviews((c) => c.filter((r) => r.id !== reviewId));
      if (authUser && /^[0-9a-f]{24}$/i.test(reviewId)) {
        void apiRequest(`/reviews/${reviewId}`, { method: "DELETE" })
          .catch((e: Error) => { if (original) setReviews((c) => [original, ...c]); toast(e.message); });
      }
    },

    toggleFollow: (handle) => {
      const shouldFollow = !following.includes(handle);
      setFollowing((c) => shouldFollow ? [...c, handle] : c.filter((h) => h !== handle));
      if (authUser) {
        void apiRequest<{ id?: string; _id?: string }>(`/users/${encodeURIComponent(handle)}`)
          .then((person) => {
            const userId = person.id ?? (person as any)._id;
            return apiRequest(`/users/${userId}/follow`, { method: shouldFollow ? "POST" : "DELETE" });
          })
          .catch((e: Error) => {
            setFollowing((c) => shouldFollow ? c.filter((h) => h !== handle) : c.includes(handle) ? c : [...c, handle]);
            toast(e.message);
          });
      }
    },

    toggleLike: (postId) => {
      const post = posts.find((p) => p.id === postId);
      setPosts((c) => c.map((p) => p.id === postId ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p));
      if (authUser && post && /^[0-9a-f]{24}$/i.test(postId)) {
        void apiRequest(`/posts/${postId}/like`, { method: post.liked ? "DELETE" : "POST" })
          .catch((e: Error) => { setPosts((c) => c.map((p) => p.id === postId ? { ...p, liked: post.liked, likes: post.likes } : p)); toast(e.message); });
      }
    },

    addPost: (text, movieId) => {
      const movie = movieId ? catalogMovies.find((m) => m.id === movieId) : undefined;
      const localPost: IPost = {
        _id: crypto.randomUUID(), id: crypto.randomUUID(),
        authorId: profile.handle, author: { username: profile.handle, displayName: profile.name },
        text, movieId, visibility: "PUBLIC", likes: 0, liked: false,
        comments: 0, commentCount: 0, createdAt: "Just now", updatedAt: "Just now",
        user: profile.name, handle: profile.handle, avatar: profile.avatar, time: "Just now",
      };
      setPosts((c) => [localPost, ...c]);
      if (authUser) {
        void apiRequest<{ _id: string }>("/posts", { method: "POST", body: JSON.stringify({ text, providerMovieId: movie?.tmdbId ?? (movie?.providerMovieId ? Number(movie.providerMovieId) : undefined) }) })
          .then((item) => setPosts((c) => c.map((p) => p.id === localPost.id ? { ...p, id: item._id, _id: item._id } : p)))
          .catch((e: Error) => { setPosts((c) => c.filter((p) => p.id !== localPost.id)); toast(e.message); });
      }
    },

    editPost: (postId, text) => {
      const original = posts.find((p) => p.id === postId);
      setPosts((c) => c.map((p) => p.id === postId ? { ...p, text } : p));
      if (authUser && /^[0-9a-f]{24}$/i.test(postId)) {
        void apiRequest(`/posts/${postId}`, { method: "PATCH", body: JSON.stringify({ text }) })
          .catch((e: Error) => { if (original) setPosts((c) => c.map((p) => p.id === postId ? { ...p, text: original.text } : p)); toast(e.message); });
      }
    },

    deletePost: (postId) => {
      const original = posts.find((p) => p.id === postId);
      setPosts((c) => c.filter((p) => p.id !== postId));
      if (authUser && /^[0-9a-f]{24}$/i.test(postId)) {
        void apiRequest(`/posts/${postId}`, { method: "DELETE" })
          .catch((e: Error) => { if (original) setPosts((c) => [original, ...c]); toast(e.message); });
      }
    },

    addComment: (postId, text) => {
      const comment: IComment = {
        _id: crypto.randomUUID(), id: crypto.randomUUID(), postId,
        authorId: profile.handle, body: text, text,
        createdAt: "Just now", updatedAt: "Just now",
        user: profile.name, handle: profile.handle, avatar: profile.avatar,
      };
      setPostComments((c) => ({ ...c, [postId]: [...(c[postId] ?? []), comment] }));
      setPosts((c) => c.map((p) => p.id === postId ? { ...p, commentCount: (p.commentCount ?? 0) + 1 } : p));
      if (authUser && /^[0-9a-f]{24}$/i.test(postId)) {
        void apiRequest(`/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ body: text }) })
          .catch((e: Error) => {
            setPostComments((c) => ({ ...c, [postId]: (c[postId] ?? []).filter((cm) => cm.id !== comment.id) }));
            setPosts((cc) => cc.map((p) => p.id === postId ? { ...p, commentCount: Math.max(0, (p.commentCount ?? 0) - 1) } : p));
            toast(e.message);
          });
      }
    },

    editComment: (postId, commentId, text) => {
      const original = (postComments[postId] ?? []).find((c) => c.id === commentId);
      setPostComments((c) => ({ ...c, [postId]: (c[postId] ?? []).map((cm) => cm.id === commentId ? { ...cm, text, body: text } : cm) }));
      if (authUser && /^[0-9a-f]{24}$/i.test(commentId)) {
        void apiRequest(`/comments/${commentId}`, { method: "PATCH", body: JSON.stringify({ body: text }) })
          .catch((e: Error) => {
            if (original) setPostComments((c) => ({ ...c, [postId]: (c[postId] ?? []).map((cm) => cm.id === commentId ? original : cm) }));
            toast(e.message);
          });
      }
    },

    deleteComment: (postId, commentId) => {
      const original = (postComments[postId] ?? []).find((c) => c.id === commentId);
      setPostComments((c) => ({ ...c, [postId]: (c[postId] ?? []).filter((cm) => cm.id !== commentId) }));
      setPosts((c) => c.map((p) => p.id === postId ? { ...p, commentCount: Math.max(0, (p.commentCount ?? 0) - 1) } : p));
      if (authUser && /^[0-9a-f]{24}$/i.test(commentId)) {
        void apiRequest(`/comments/${commentId}`, { method: "DELETE" })
          .catch((e: Error) => {
            if (original) setPostComments((c) => ({ ...c, [postId]: [...(c[postId] ?? []), original] }));
            setPosts((cc) => cc.map((p) => p.id === postId ? { ...p, commentCount: (p.commentCount ?? 0) + 1 } : p));
            toast(e.message);
          });
      }
    },

    loadComments: async (postId) => {
      if (!authUser || !/^[0-9a-f]{24}$/i.test(postId)) return;
      try {
        const items = await apiRequest<any[]>(`/posts/${postId}/comments?limit=50`);
        setPostComments((c) => ({
          ...c,
          [postId]: items.map((item) => {
            const author = item.authorId as any;
            const displayName = author?.displayName ?? "Film lover";
            return {
              _id: String(item._id), id: String(item._id),
              postId, authorId: author?.username ?? "filmlover",
              body: String(item.body ?? ""), text: String(item.body ?? ""),
              createdAt: "", updatedAt: "",
              user: displayName, handle: author?.username ?? "filmlover",
              avatar: getAvatarInitials(displayName),
            } as IComment;
          }),
        }));
      } catch (e) {
        toast((e as Error).message);
      }
    },

    saveProfile: (next) => {
      setProfile(next);
      if (authUser) {
        setAuthUser((u) => u ? { ...u, username: next.handle, displayName: next.name, bio: next.bio } as IUser : u);
        void apiRequest("/users/me", {
          method: "PATCH",
          body: JSON.stringify({
            username: next.handle, displayName: next.name, bio: next.bio,
            favoriteGenres: [...new Set(next.favoriteGenres.map((g) => genreIds[g]).filter(Boolean))],
            preferredLanguages: [...new Set(next.languages.map((l) => languageCodes[l]).filter(Boolean))],
          }),
        }).catch((e: Error) => {
          setProfile(profile);
          setAuthUser((u) => u ? { ...u, username: profile.handle, displayName: profile.name, bio: profile.bio } as IUser : u);
          toast(e.message);
        });
      }
    },
  }), [watchlist, reviews, posts, postComments, catalogMovies, following, profile, authUser, watchlistIds]);

  return (
    <StoreContext.Provider value={store}>
      <AiContext.Provider value={{ movieContext: aiMovieContext, setMovieContext: setAiMovieContext }}>
        <AppShell />
        {toastMessage && (
          <div className="toast" role="status">✓ {toastMessage}</div>
        )}
      </AiContext.Provider>
    </StoreContext.Provider>
  );
}
