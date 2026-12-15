import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import Joi from "joi";
import { config } from "../config";
import { requireAuth } from "../auth";
import { ApiError, asyncRoute, success, validate } from "../http";
import { RefreshSession, User } from "../models";

export const authRouter = Router();
const refreshCookie = "cinecircle_refresh";
const refreshLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = () => ({
  httpOnly: true,
  secure: config.env === "production",
  sameSite: (config.env === "production" ? "none" : "lax") as "none" | "lax",
  path: "/api/v1/auth",
  maxAge: refreshLifetimeMs,
});
const registerSchema = Joi.object({
  displayName: Joi.string().trim().min(1).max(50).required(),
  username: Joi.string().trim().lowercase().pattern(/^[a-z0-9_]{3,24}$/).required(),
  email: Joi.string().trim().lowercase().email().max(254).required(),
  password: Joi.string().min(8).max(128).required(),
});
const loginSchema = Joi.object({ email: Joi.string().trim().lowercase().email().required(), password: Joi.string().min(1).max(128).required() });
const passwordSchema = Joi.object({ currentPassword: Joi.string().required(), newPassword: Joi.string().min(8).max(128).required() });

const tokenHash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const publicUser = (user: { _id: { toString(): string }; username: string; displayName: string; bio?: string; avatarUrl?: string; favoriteGenres?: number[]; preferredLanguages?: string[] }) => ({
  id: user._id.toString(), username: user.username, displayName: user.displayName, bio: user.bio ?? "", avatarUrl: user.avatarUrl ?? "",
  favoriteGenres: user.favoriteGenres ?? [], preferredLanguages: user.preferredLanguages ?? [],
});
const signAccess = (userId: string) => jwt.sign({}, config.accessTokenSecret, { subject: userId, expiresIn: "15m" });

async function createRefreshSession(userId: string) {
  const expiresAt = new Date(Date.now() + refreshLifetimeMs);
  const session = await RefreshSession.create({ userId, tokenHash: "pending", expiresAt });
  const refreshToken = jwt.sign({ sid: session._id.toString() }, config.refreshTokenSecret, { subject: userId, expiresIn: "7d" });
  session.tokenHash = tokenHash(refreshToken);
  await session.save();
  return refreshToken;
}

authRouter.post("/register", validate(registerSchema), asyncRoute(async (req, res) => {
  const { displayName, username, email, password } = req.body as { displayName: string; username: string; email: string; password: string };
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await User.create({ displayName, username, email, passwordHash });
    const refreshToken = await createRefreshSession(user._id.toString());
    res.cookie(refreshCookie, refreshToken, cookieOptions());
    success(res, { user: publicUser(user), accessToken: signAccess(user._id.toString()) }, 201);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) throw new ApiError(409, "CONFLICT", "That email or username is already in use.");
    throw error;
  }
}));

authRouter.post("/login", validate(loginSchema), asyncRoute(async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash as string) : false;
  if (!user || !passwordMatches) throw new ApiError(401, "UNAUTHORIZED", "Email or password is incorrect.");
  const refreshToken = await createRefreshSession(user._id.toString());
  res.cookie(refreshCookie, refreshToken, cookieOptions());
  success(res, { user: publicUser(user), accessToken: signAccess(user._id.toString()) });
}));

authRouter.post("/refresh", asyncRoute(async (req, res) => {
  const refreshToken = req.cookies?.[refreshCookie] as string | undefined;
  if (!refreshToken) throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
  let payload: jwt.JwtPayload;
  try { payload = jwt.verify(refreshToken, config.refreshTokenSecret) as jwt.JwtPayload; }
  catch { res.clearCookie(refreshCookie, cookieOptions()); throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Sign in again."); }
  const sessionId = typeof payload.sid === "string" ? payload.sid : "";
  const userId = typeof payload.sub === "string" ? payload.sub : "";
  if (!sessionId || !userId) throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Sign in again.");
  const oldHash = tokenHash(refreshToken);
  const nextExpiresAt = new Date(Date.now() + refreshLifetimeMs);
  const nextRefreshToken = jwt.sign({ sid: sessionId }, config.refreshTokenSecret, { subject: userId, expiresIn: "7d" });
  const rotated = await RefreshSession.findOneAndUpdate(
    { _id: sessionId, userId, tokenHash: oldHash, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { tokenHash: tokenHash(nextRefreshToken), expiresAt: nextExpiresAt } },
    { new: true },
  );
  if (!rotated) { res.clearCookie(refreshCookie, cookieOptions()); throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Sign in again."); }
  res.cookie(refreshCookie, nextRefreshToken, cookieOptions());
  success(res, { accessToken: signAccess(userId) });
}));

authRouter.post("/logout", asyncRoute(async (req, res) => {
  const refreshToken = req.cookies?.[refreshCookie] as string | undefined;
  if (refreshToken) {
    try {
      const payload = jwt.verify(refreshToken, config.refreshTokenSecret) as jwt.JwtPayload;
      if (typeof payload.sid === "string") await RefreshSession.findByIdAndUpdate(payload.sid, { $set: { revokedAt: new Date() } });
    } catch { /* logout remains successful for an expired cookie */ }
  }
  res.clearCookie(refreshCookie, cookieOptions());
  success(res, { loggedOut: true });
}));

authRouter.get("/me", requireAuth, asyncRoute(async (req, res) => {
  const user = await User.findById(req.auth?.userId);
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "This account is no longer available.");
  success(res, publicUser(user));
}));

authRouter.patch("/password", requireAuth, validate(passwordSchema), asyncRoute(async (req, res) => {
  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
  const user = await User.findById(req.auth?.userId).select("+passwordHash");
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash as string))) throw new ApiError(400, "VALIDATION_ERROR", "Current password is incorrect.");
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  await RefreshSession.updateMany({ userId: user._id }, { $set: { revokedAt: new Date() } });
  res.clearCookie(refreshCookie, cookieOptions());
  success(res, { passwordUpdated: true });
}));
