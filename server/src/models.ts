import mongoose, { Schema, Types } from "mongoose";

const userSchema = new Schema({
  username: { type: String, required: true, trim: true, lowercase: true, unique: true, minlength: 3, maxlength: 24 },
  displayName: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  bio: { type: String, default: "", maxlength: 180 },
  avatarUrl: { type: String, default: "" },
  favoriteGenres: { type: [Number], default: [] },
  preferredLanguages: { type: [String], default: [] },
  profileVisibility: { type: String, enum: ["PUBLIC", "PRIVATE"], default: "PUBLIC" },
}, { timestamps: true, toJSON: { transform: (_doc, ret) => { Reflect.deleteProperty(ret, "passwordHash"); Reflect.deleteProperty(ret, "email"); return ret; } } });

const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null },
}, { timestamps: true });

const reviewSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  providerMovieId: { type: Number, required: true },
  rating: { type: Number, required: true, min: 0.5, max: 5 },
  title: { type: String, trim: true, default: "", maxlength: 100 },
  body: { type: String, required: true, trim: true, maxlength: 4000 },
  containsSpoilers: { type: Boolean, default: false },
}, { timestamps: true });
reviewSchema.index({ userId: 1, providerMovieId: 1 }, { unique: true });
reviewSchema.index({ providerMovieId: 1, createdAt: -1 });

const watchlistSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  providerMovieId: { type: Number, required: true },
  status: { type: String, enum: ["WANT_TO_WATCH", "WATCHED"], default: "WANT_TO_WATCH" },
  watchedAt: { type: Date, default: null },
}, { timestamps: true });
watchlistSchema.index({ userId: 1, providerMovieId: 1 }, { unique: true });
watchlistSchema.index({ userId: 1, status: 1, createdAt: -1 });

const followSchema = new Schema({
  followerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  followingId: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followSchema.index({ followingId: 1, createdAt: -1 });

const postSchema = new Schema({
  authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, trim: true, maxlength: 2000 },
  providerMovieId: { type: Number, default: null },
  visibility: { type: String, enum: ["PUBLIC", "FOLLOWERS"], default: "PUBLIC" },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });

const commentSchema = new Schema({
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  body: { type: String, required: true, trim: true, maxlength: 1000 },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
commentSchema.index({ postId: 1, createdAt: 1 });

const likeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
likeSchema.index({ userId: 1, postId: 1 }, { unique: true });

export const User = mongoose.models.User ?? mongoose.model("User", userSchema);
export const RefreshSession = mongoose.models.RefreshSession ?? mongoose.model("RefreshSession", refreshSessionSchema);
export const Review = mongoose.models.Review ?? mongoose.model("Review", reviewSchema);
export const WatchlistItem = mongoose.models.WatchlistItem ?? mongoose.model("WatchlistItem", watchlistSchema);
export const Follow = mongoose.models.Follow ?? mongoose.model("Follow", followSchema);
export const Post = mongoose.models.Post ?? mongoose.model("Post", postSchema);
export const Comment = mongoose.models.Comment ?? mongoose.model("Comment", commentSchema);
export const Like = mongoose.models.Like ?? mongoose.model("Like", likeSchema);
export type Id = Types.ObjectId;
