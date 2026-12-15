/*************************************************
 * CineCircle
 * route.ts (users)
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Response } from "express";
import mongoose from "mongoose";
import Joi from "joi";
import UserModel from "../../model/UserModel";
import FollowModel from "../../model/FollowModel";
import ReviewModel from "../../model/ReviewModel";
import { auth, optionalAuth } from "../../middlewares";
import { AuthRequest } from "../../utils/apiInterface";
import { onSend_CatchResponse, onSend_ErrorResponse, onSend_SuccessResponse, onParse_PaginationQuery } from "../../utils/helper";
import { apiMessage } from "../../utils/apiMessage";
import httpStatus from "http-status";

const route = express.Router();

function sanitiseUser(user: any) {
    const { passwordHash, __v, emailId, ...safe } = user;
    return { ...safe, id: safe._id?.toString() };
}

/** GET /users/search?q= */
route.get("/search", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const q = String(req.query.q ?? "").trim();
        if (!q) return onSend_SuccessResponse(res, [], apiMessage.success);
        const users = await UserModel.find({
            $or: [
                { username: { $regex: q, $options: "i" } },
                { displayName: { $regex: q, $options: "i" } },
            ],
        })
            .limit(20)
            .lean();
        return onSend_SuccessResponse(res, users.map(sanitiseUser), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /users/suggested?limit= */
route.get("/suggested", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const limit = Math.min(Number(req.query.limit) || 18, 50);
        const filter: any = {};
        if (req.user) filter._id = { $ne: req.user._id };
        const users = await UserModel.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
        return onSend_SuccessResponse(res, users.map(sanitiseUser), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** PATCH /users/me */
route.patch("/me", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const schema = Joi.object({
            displayName: Joi.string().min(1).max(50).optional(),
            username: Joi.string().min(3).max(24).lowercase().optional(),
            bio: Joi.string().max(180).allow("").optional(),
            avatarUrl: Joi.string().uri().allow("").optional(),
            favoriteGenres: Joi.array().items(Joi.number()).optional(),
            preferredLanguages: Joi.array().items(Joi.string()).optional(),
            profileVisibility: Joi.string().valid("PUBLIC", "PRIVATE").optional(),
        });

        const { error, value } = schema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        if (value.username) {
            const existing = await UserModel.findOne({ username: value.username, _id: { $ne: req.user._id } });
            if (existing) return onSend_ErrorResponse(res, httpStatus.CONFLICT, apiMessage.usernameAlreadyExists);
        }

        const updated = await UserModel.findByIdAndUpdate(req.user._id, { $set: value }, { new: true }).lean();
        if (!updated) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);

        return onSend_SuccessResponse(res, sanitiseUser(updated), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /users/:username/followers */
route.get("/:username/followers", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const user = await UserModel.findOne({ username: req.params.username.toLowerCase() }).lean();
        if (!user) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);

        const { limit, skip } = onParse_PaginationQuery(req.query);
        const follows = await FollowModel.find({ followingId: user._id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("followerId", "username displayName bio avatarUrl")
            .lean();

        return onSend_SuccessResponse(res, follows.map((f: any) => sanitiseUser(f.followerId)), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /users/:username/following */
route.get("/:username/following", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const user = await UserModel.findOne({ username: req.params.username.toLowerCase() }).lean();
        if (!user) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);

        const { limit, skip } = onParse_PaginationQuery(req.query);
        const follows = await FollowModel.find({ followerId: user._id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("followingId", "username displayName bio avatarUrl")
            .lean();

        return onSend_SuccessResponse(res, follows.map((f: any) => sanitiseUser(f.followingId)), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /users/:username/reviews */
route.get("/:username/reviews", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const user = await UserModel.findOne({ username: req.params.username.toLowerCase() }).lean();
        if (!user) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);

        const { limit, skip } = onParse_PaginationQuery(req.query);
        const reviews = await ReviewModel.find({ userId: user._id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("userId", "username displayName avatarUrl")
            .lean();

        return onSend_SuccessResponse(res, reviews, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** POST /users/:userId/follow */
route.post("/:userId/follow", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const targetId = req.params.userId;
        if (!mongoose.Types.ObjectId.isValid(targetId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid user ID.");
        }

        if (targetId === req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "You cannot follow yourself.");
        }

        const target = await UserModel.findById(targetId).lean();
        if (!target) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);

        await FollowModel.findOneAndUpdate(
            { followerId: req.user._id, followingId: targetId },
            { followerId: req.user._id, followingId: targetId },
            { upsert: true, new: true }
        );

        return onSend_SuccessResponse(res, { following: true }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /users/:userId/follow */
route.delete("/:userId/follow", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const targetId = req.params.userId;
        if (!mongoose.Types.ObjectId.isValid(targetId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid user ID.");
        }

        await FollowModel.deleteOne({ followerId: req.user._id, followingId: targetId });
        return onSend_SuccessResponse(res, { following: false }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /users/:username  — must be last to avoid shadowing named sub-paths */
route.get("/:username", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const user = await UserModel.findOne({ username: req.params.username.toLowerCase() }).lean();
        if (!user) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, apiMessage.userNotFound);

        const [followerCount, followingCount, reviewCount] = await Promise.all([
            FollowModel.countDocuments({ followingId: user._id }),
            FollowModel.countDocuments({ followerId: user._id }),
            ReviewModel.countDocuments({ userId: user._id }),
        ]);

        let isFollowing = false;
        if (req.user) {
            const f = await FollowModel.findOne({ followerId: req.user._id, followingId: user._id });
            isFollowing = Boolean(f);
        }

        return onSend_SuccessResponse(res, {
            ...sanitiseUser(user),
            followerCount,
            followingCount,
            reviewCount,
            isFollowing,
        }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

export default route;
