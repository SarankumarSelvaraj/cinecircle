import { Router } from "express";
import Joi from "joi";
import mongoose from "mongoose";
import { optionalAuth, requireAuth } from "../auth";
import { ApiError, asyncRoute, success, validate } from "../http";
import { Comment, Follow, Like, Post, Review, User, WatchlistItem } from "../models";

export const communityRouter = Router();
const id = Joi.string().hex().length(24);
const usernameParams = Joi.object({ username: Joi.string().trim().lowercase().pattern(/^[a-z0-9_]{3,24}$/).required() });
const userIdParams = Joi.object({ userId: id.required() });
const reviewIdParams = Joi.object({ reviewId: id.required() });
const postIdParams = Joi.object({ postId: id.required() });
const commentIdParams = Joi.object({ commentId: id.required() });
const movieIdParams = Joi.object({ providerMovieId: Joi.number().integer().positive().required() });
const pageQuery = Joi.object({ limit: Joi.number().integer().min(1).max(50).default(20), cursor: Joi.string().max(100).optional() });
const profilePatch = Joi.object({
  username: Joi.string().trim().lowercase().pattern(/^[a-z0-9_]{3,24}$/),
  displayName: Joi.string().trim().min(1).max(50), bio: Joi.string().trim().allow("").max(180), avatarUrl: Joi.string().uri().allow(""),
  favoriteGenres: Joi.array().items(Joi.number().integer().positive()).max(30), preferredLanguages: Joi.array().items(Joi.string().length(2)).max(30),
  profileVisibility: Joi.string().valid("PUBLIC", "PRIVATE"),
}).min(1);
const reviewBody = Joi.object({
  providerMovieId: Joi.number().integer().positive().required(),
  rating: Joi.number().min(0.5).max(5).custom((value, helpers) => Number.isInteger(value * 2) ? value : helpers.error("number.base"), "half-star rating"),
  title: Joi.string().trim().allow("").max(100).default(""), body: Joi.string().trim().min(1).max(4000).required(), containsSpoilers: Joi.boolean().default(false),
});
const reviewPatch = Joi.object({ rating: reviewBody.extract("rating"), title: reviewBody.extract("title"), body: reviewBody.extract("body"), containsSpoilers: reviewBody.extract("containsSpoilers") }).min(1);
const watchlistBody = Joi.object({ providerMovieId: Joi.number().integer().positive().required(), status: Joi.string().valid("WANT_TO_WATCH", "WATCHED").default("WANT_TO_WATCH") });
const watchlistPatch = Joi.object({ status: Joi.string().valid("WANT_TO_WATCH", "WATCHED").required() });
const postBody = Joi.object({ text: Joi.string().trim().min(1).max(2000).required(), providerMovieId: Joi.number().integer().positive().allow(null), visibility: Joi.string().valid("PUBLIC", "FOLLOWERS").default("PUBLIC") });
const postPatch = Joi.object({ text: Joi.string().trim().min(1).max(2000), providerMovieId: Joi.number().integer().positive().allow(null), visibility: Joi.string().valid("PUBLIC", "FOLLOWERS") }).min(1);
const commentBody = Joi.object({ body: Joi.string().trim().min(1).max(1000).required() });
const searchQuery = Joi.object({ q: Joi.string().trim().min(1).max(50).required(), limit: Joi.number().integer().min(1).max(30).default(12) });

const safeUser = (user: { _id: { toString(): string }; username: string; displayName: string; bio?: string; avatarUrl?: string }) => ({
  id: user._id.toString(), username: user.username, displayName: user.displayName, bio: user.bio ?? "", avatarUrl: user.avatarUrl ?? "",
});
const parseCursor = (cursor?: string) => {
  if (!cursor) return undefined;
  try { const date = new Date(Buffer.from(cursor, "base64url").toString("utf8")); return Number.isNaN(date.getTime()) ? undefined : date; }
  catch { return undefined; }
};
const makeCursor = (date: Date) => Buffer.from(date.toISOString()).toString("base64url");
const requireObjectId = (value: string) => { if (!mongoose.isValidObjectId(value)) throw new ApiError(400, "VALIDATION_ERROR", "The supplied id is invalid."); };

communityRouter.patch("/users/me", requireAuth, validate(profilePatch), asyncRoute(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.auth?.userId, { $set: req.body }, { new: true, runValidators: true });
  if (!user) throw new ApiError(404, "NOT_FOUND", "Profile not found.");
  success(res, safeUser(user));
}));

communityRouter.get("/users/search", optionalAuth, validate(searchQuery, "query"), asyncRoute(async (req, res) => {
  const { q, limit } = req.query as unknown as { q: string; limit: number };
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const users = await User.find({ $or: [{ username: { $regex: escaped, $options: "i" } }, { displayName: { $regex: escaped, $options: "i" } }], profileVisibility: "PUBLIC" }).select("username displayName bio avatarUrl").limit(limit).lean();
  success(res, users.map((user) => ({ id: String(user._id), username: user.username, displayName: user.displayName, bio: user.bio, avatarUrl: user.avatarUrl })));
}));

communityRouter.get("/users/suggested", optionalAuth, validate(Joi.object({ limit: Joi.number().integer().min(1).max(30).default(12) }), "query"), asyncRoute(async (req, res) => {
  const { limit } = req.query as unknown as { limit: number };
  const viewer = req.auth ? await User.findById(req.auth.userId).select("favoriteGenres preferredLanguages") : null;
  const followed = req.auth ? await Follow.find({ followerId: req.auth.userId }).distinct("followingId") : [];
  const excluded = [ ...(req.auth ? [req.auth.userId] : []), ...followed.map(String) ];
  const candidates = await User.find({ profileVisibility: "PUBLIC", _id: { $nin: excluded } }).select("username displayName bio avatarUrl favoriteGenres preferredLanguages createdAt").sort({ createdAt: -1 }).limit(60).lean() as unknown as Array<Parameters<typeof safeUser>[0] & { favoriteGenres: number[]; preferredLanguages: string[]; createdAt: Date }>;
  const genrePrefs = new Set<number>(viewer?.favoriteGenres ?? []);
  const languagePrefs = new Set<string>(viewer?.preferredLanguages ?? []);
  candidates.sort((a, b) => {
    const score = (user: typeof a) => user.favoriteGenres.filter((value) => genrePrefs.has(value)).length + user.preferredLanguages.filter((value) => languagePrefs.has(value)).length;
    return score(b) - score(a);
  });
  success(res, candidates.slice(0, limit).map((user) => ({ ...safeUser(user), favoriteGenres: user.favoriteGenres, preferredLanguages: user.preferredLanguages })));
}));

communityRouter.get("/users/:username", optionalAuth, validate(usernameParams, "params"), asyncRoute(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select("username displayName bio avatarUrl favoriteGenres preferredLanguages profileVisibility");
  if (!user) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const isSelf = req.auth?.userId === user._id.toString();
  const isFollower = req.auth ? Boolean(await Follow.exists({ followerId: req.auth.userId, followingId: user._id })) : false;
  if (user.profileVisibility === "PRIVATE" && !isSelf && !isFollower) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const [followers, following, reviewCount, watchedCount, isFollowing] = await Promise.all([
    Follow.countDocuments({ followingId: user._id }), Follow.countDocuments({ followerId: user._id }),
    Review.countDocuments({ userId: user._id }), WatchlistItem.countDocuments({ userId: user._id, status: "WATCHED" }),
    req.auth ? Follow.exists({ followerId: req.auth.userId, followingId: user._id }) : false,
  ]);
  success(res, { ...safeUser(user), favoriteGenres: user.favoriteGenres, preferredLanguages: user.preferredLanguages, stats: { followers, following, reviews: reviewCount, watched: watchedCount }, isFollowing: Boolean(isFollowing) });
}));

communityRouter.get("/users/:username/followers", optionalAuth, validate(usernameParams, "params"), validate(pageQuery, "query"), asyncRoute(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select("_id profileVisibility");
  if (!user) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const canView = user.profileVisibility === "PUBLIC" || req.auth?.userId === String(user._id) || (req.auth && await Follow.exists({ followerId: req.auth.userId, followingId: user._id }));
  if (!canView) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const { limit } = req.query as unknown as { limit: number };
  const links = await Follow.find({ followingId: user._id }).sort({ createdAt: -1 }).limit(limit).populate("followerId", "username displayName bio avatarUrl");
  success(res, links.map((link) => safeUser(link.followerId as unknown as Parameters<typeof safeUser>[0])));
}));

communityRouter.get("/users/:username/following", optionalAuth, validate(usernameParams, "params"), validate(pageQuery, "query"), asyncRoute(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select("_id profileVisibility");
  if (!user) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const canView = user.profileVisibility === "PUBLIC" || req.auth?.userId === String(user._id) || (req.auth && await Follow.exists({ followerId: req.auth.userId, followingId: user._id }));
  if (!canView) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const { limit } = req.query as unknown as { limit: number };
  const links = await Follow.find({ followerId: user._id }).sort({ createdAt: -1 }).limit(limit).populate("followingId", "username displayName bio avatarUrl");
  success(res, links.map((link) => safeUser(link.followingId as unknown as Parameters<typeof safeUser>[0])));
}));

communityRouter.post("/users/:userId/follow", requireAuth, validate(userIdParams, "params"), asyncRoute(async (req, res) => {
  const targetId = req.params.userId;
  if (targetId === req.auth?.userId) throw new ApiError(400, "VALIDATION_ERROR", "You cannot follow your own account.");
  if (!(await User.exists({ _id: targetId }))) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  await Follow.updateOne({ followerId: req.auth?.userId, followingId: targetId }, { $setOnInsert: { followerId: req.auth?.userId, followingId: targetId } }, { upsert: true });
  success(res, { following: true });
}));

communityRouter.delete("/users/:userId/follow", requireAuth, validate(userIdParams, "params"), asyncRoute(async (req, res) => {
  await Follow.deleteOne({ followerId: req.auth?.userId, followingId: req.params.userId });
  success(res, { following: false });
}));

communityRouter.post("/reviews", requireAuth, validate(reviewBody), asyncRoute(async (req, res) => {
  try { const review = await Review.create({ ...req.body, userId: req.auth?.userId }); success(res, review, 201); }
  catch (error) { if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) throw new ApiError(409, "CONFLICT", "You already reviewed this film. Edit your existing review instead."); throw error; }
}));

communityRouter.get("/movies/:providerMovieId/reviews", optionalAuth, validate(movieIdParams, "params"), validate(pageQuery, "query"), asyncRoute(async (req, res) => {
  const providerMovieId = Number(req.params.providerMovieId);
  const { limit, cursor } = req.query as unknown as { limit: number; cursor?: string };
  const before = parseCursor(cursor);
  const query: Record<string, unknown> = { providerMovieId };
  if (before) query.createdAt = { $lt: before };
  const page = await Review.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("userId", "username displayName avatarUrl");
  const hasMore = page.length > limit;
  const items = page.slice(0, limit);
  success(res, items, 200, { nextCursor: hasMore ? makeCursor(items[items.length - 1].createdAt) : null, hasMore });
}));

communityRouter.get("/users/:username/reviews", optionalAuth, validate(usernameParams, "params"), validate(pageQuery, "query"), asyncRoute(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select("_id profileVisibility");
  if (!user) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const visible = user.profileVisibility === "PUBLIC" || req.auth?.userId === String(user._id) || (req.auth && await Follow.exists({ followerId: req.auth.userId, followingId: user._id }));
  if (!visible) throw new ApiError(404, "NOT_FOUND", "That profile could not be found.");
  const { limit, cursor } = req.query as unknown as { limit: number; cursor?: string };
  const before = parseCursor(cursor);
  const query: Record<string, unknown> = { userId: user._id };
  if (before) query.createdAt = { $lt: before };
  const reviews = await Review.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("userId", "username displayName avatarUrl");
  const hasMore = reviews.length > limit;
  const items = reviews.slice(0, limit);
  success(res, items, 200, { nextCursor: hasMore ? makeCursor(items[items.length - 1].createdAt) : null, hasMore });
}));

communityRouter.patch("/reviews/:reviewId", requireAuth, validate(reviewIdParams, "params"), validate(reviewPatch), asyncRoute(async (req, res) => {
  requireObjectId(req.params.reviewId);
  const review = await Review.findOneAndUpdate({ _id: req.params.reviewId, userId: req.auth?.userId }, { $set: req.body }, { new: true, runValidators: true });
  if (!review) throw new ApiError(404, "NOT_FOUND", "Review not found.");
  success(res, review);
}));

communityRouter.delete("/reviews/:reviewId", requireAuth, validate(reviewIdParams, "params"), asyncRoute(async (req, res) => {
  const result = await Review.deleteOne({ _id: req.params.reviewId, userId: req.auth?.userId });
  if (!result.deletedCount) throw new ApiError(404, "NOT_FOUND", "Review not found.");
  res.status(204).end();
}));

communityRouter.get("/watchlist", requireAuth, validate(Joi.object({ status: Joi.string().valid("WANT_TO_WATCH", "WATCHED").optional(), limit: Joi.number().integer().min(1).max(50).default(30) }), "query"), asyncRoute(async (req, res) => {
  const { status, limit } = req.query as unknown as { status?: string; limit: number };
  const query: Record<string, unknown> = { userId: req.auth?.userId };
  if (status) query.status = status;
  const items = await WatchlistItem.find(query).sort({ updatedAt: -1 }).limit(limit);
  success(res, items);
}));

communityRouter.post("/watchlist", requireAuth, validate(watchlistBody), asyncRoute(async (req, res) => {
  const { providerMovieId, status } = req.body as { providerMovieId: number; status: string };
  const item = await WatchlistItem.findOneAndUpdate(
    { userId: req.auth?.userId, providerMovieId },
    { $set: { status, watchedAt: status === "WATCHED" ? new Date() : null }, $setOnInsert: { userId: req.auth?.userId, providerMovieId } },
    { new: true, upsert: true, runValidators: true },
  );
  success(res, item, 201);
}));

communityRouter.patch("/watchlist/:itemId", requireAuth, validate(Joi.object({ itemId: id.required() }), "params"), validate(watchlistPatch), asyncRoute(async (req, res) => {
  const status = (req.body as { status: "WANT_TO_WATCH" | "WATCHED" }).status;
  const item = await WatchlistItem.findOneAndUpdate({ _id: req.params.itemId, userId: req.auth?.userId }, { $set: { status, watchedAt: status === "WATCHED" ? new Date() : null } }, { new: true, runValidators: true });
  if (!item) throw new ApiError(404, "NOT_FOUND", "Watchlist item not found.");
  success(res, item);
}));

communityRouter.delete("/watchlist/:itemId", requireAuth, validate(Joi.object({ itemId: id.required() }), "params"), asyncRoute(async (req, res) => {
  const result = await WatchlistItem.deleteOne({ _id: req.params.itemId, userId: req.auth?.userId });
  if (!result.deletedCount) throw new ApiError(404, "NOT_FOUND", "Watchlist item not found.");
  res.status(204).end();
}));

async function formatPosts(items: Array<Record<string, unknown> & { _id: mongoose.Types.ObjectId; authorId: unknown; createdAt: Date }>, userId?: string) {
  return Promise.all(items.map(async (post) => {
    const author = post.authorId as { _id: mongoose.Types.ObjectId; username: string; displayName: string; avatarUrl?: string };
    const [likes, comments, liked] = await Promise.all([
      Like.countDocuments({ postId: post._id }), Comment.countDocuments({ postId: post._id, deletedAt: null }),
      userId ? Like.exists({ postId: post._id, userId }) : false,
    ]);
    return { id: post._id.toString(), author: safeUser(author), text: post.text, providerMovieId: post.providerMovieId ?? null, visibility: post.visibility, createdAt: post.createdAt, likes, comments, liked: Boolean(liked) };
  }));
}

communityRouter.get("/feed/following", requireAuth, validate(pageQuery, "query"), asyncRoute(async (req, res) => {
  const { limit, cursor } = req.query as unknown as { limit: number; cursor?: string };
  const follows = await Follow.find({ followerId: req.auth?.userId }).select("followingId").lean();
  const authorIds = [req.auth?.userId, ...follows.map((item) => String(item.followingId))];
  const query: Record<string, unknown> = { authorId: { $in: authorIds }, deletedAt: null, $or: [{ visibility: "PUBLIC" }, { authorId: req.auth?.userId }] };
  const before = parseCursor(cursor);
  if (before) query.createdAt = { $lt: before };
  const results = await Post.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("authorId", "username displayName avatarUrl") as unknown as Array<Record<string, unknown> & { _id: mongoose.Types.ObjectId; authorId: unknown; createdAt: Date }>;
  const hasMore = results.length > limit;
  const items = results.slice(0, limit);
  success(res, await formatPosts(items, req.auth?.userId), 200, { nextCursor: hasMore && items.length ? makeCursor(items[items.length - 1].createdAt) : null, hasMore });
}));

communityRouter.post("/posts", requireAuth, validate(postBody), asyncRoute(async (req, res) => {
  const post = await Post.create({ ...req.body, authorId: req.auth?.userId });
  success(res, post, 201);
}));

communityRouter.get("/posts/:postId", optionalAuth, validate(postIdParams, "params"), asyncRoute(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, deletedAt: null }).populate("authorId", "username displayName avatarUrl") as unknown as (Record<string, unknown> & { _id: mongoose.Types.ObjectId; authorId: unknown; createdAt: Date }) | null;
  if (!post) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  const author = post.authorId as { _id: mongoose.Types.ObjectId };
  if (post.visibility === "FOLLOWERS" && req.auth?.userId !== String(author._id) && !(req.auth && await Follow.exists({ followerId: req.auth.userId, followingId: author._id }))) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  success(res, (await formatPosts([post], req.auth?.userId))[0]);
}));

communityRouter.patch("/posts/:postId", requireAuth, validate(postIdParams, "params"), validate(postPatch), asyncRoute(async (req, res) => {
  const post = await Post.findOneAndUpdate({ _id: req.params.postId, authorId: req.auth?.userId, deletedAt: null }, { $set: req.body }, { new: true, runValidators: true });
  if (!post) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  success(res, post);
}));

communityRouter.delete("/posts/:postId", requireAuth, validate(postIdParams, "params"), asyncRoute(async (req, res) => {
  const post = await Post.findOneAndUpdate({ _id: req.params.postId, authorId: req.auth?.userId, deletedAt: null }, { $set: { deletedAt: new Date() } });
  if (!post) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  await Promise.all([Like.deleteMany({ postId: post._id }), Comment.updateMany({ postId: post._id }, { $set: { deletedAt: new Date() } })]);
  res.status(204).end();
}));

communityRouter.post("/posts/:postId/like", requireAuth, validate(postIdParams, "params"), asyncRoute(async (req, res) => {
  if (!(await Post.exists({ _id: req.params.postId, deletedAt: null }))) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  await Like.updateOne({ userId: req.auth?.userId, postId: req.params.postId }, { $setOnInsert: { userId: req.auth?.userId, postId: req.params.postId } }, { upsert: true });
  success(res, { liked: true });
}));

communityRouter.delete("/posts/:postId/like", requireAuth, validate(postIdParams, "params"), asyncRoute(async (req, res) => {
  await Like.deleteOne({ userId: req.auth?.userId, postId: req.params.postId });
  success(res, { liked: false });
}));

communityRouter.get("/posts/:postId/comments", optionalAuth, validate(postIdParams, "params"), validate(pageQuery, "query"), asyncRoute(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, deletedAt: null }).select("authorId visibility");
  if (!post) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  if (post.visibility === "FOLLOWERS" && req.auth?.userId !== String(post.authorId) && !(req.auth && await Follow.exists({ followerId: req.auth.userId, followingId: post.authorId }))) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  const { limit, cursor } = req.query as unknown as { limit: number; cursor?: string };
  const query: Record<string, unknown> = { postId: post._id, deletedAt: null };
  const before = parseCursor(cursor);
  if (before) query.createdAt = { $lt: before };
  const comments = await Comment.find(query).sort({ createdAt: -1 }).limit(limit + 1).populate("authorId", "username displayName avatarUrl");
  const hasMore = comments.length > limit;
  const items = comments.slice(0, limit);
  success(res, items, 200, { nextCursor: hasMore && items.length ? makeCursor(items[items.length - 1].createdAt) : null, hasMore });
}));

communityRouter.post("/posts/:postId/comments", requireAuth, validate(postIdParams, "params"), validate(commentBody), asyncRoute(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.postId, deletedAt: null }).select("authorId visibility");
  if (!post) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  if (post.visibility === "FOLLOWERS" && req.auth?.userId !== String(post.authorId) && !(await Follow.exists({ followerId: req.auth?.userId, followingId: post.authorId }))) throw new ApiError(404, "NOT_FOUND", "Post not found.");
  const comment = await Comment.create({ postId: post._id, authorId: req.auth?.userId, body: (req.body as { body: string }).body });
  success(res, comment, 201);
}));

communityRouter.patch("/comments/:commentId", requireAuth, validate(commentIdParams, "params"), validate(commentBody), asyncRoute(async (req, res) => {
  const comment = await Comment.findOneAndUpdate({ _id: req.params.commentId, authorId: req.auth?.userId, deletedAt: null }, { $set: { body: (req.body as { body: string }).body } }, { new: true });
  if (!comment) throw new ApiError(404, "NOT_FOUND", "Comment not found.");
  success(res, comment);
}));

communityRouter.delete("/comments/:commentId", requireAuth, validate(commentIdParams, "params"), asyncRoute(async (req, res) => {
  const comment = await Comment.findOneAndUpdate({ _id: req.params.commentId, authorId: req.auth?.userId, deletedAt: null }, { $set: { deletedAt: new Date() } });
  if (!comment) throw new ApiError(404, "NOT_FOUND", "Comment not found.");
  res.status(204).end();
}));
