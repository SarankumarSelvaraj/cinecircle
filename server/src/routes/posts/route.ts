/*************************************************
 * CineCircle
 * route.ts (posts + comments + likes + feed)
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Response } from "express";
import mongoose from "mongoose";
import Joi from "joi";
import PostModel from "../../model/PostModel";
import CommentModel from "../../model/CommentModel";
import LikeModel from "../../model/LikeModel";
import FollowModel from "../../model/FollowModel";
import { auth, optionalAuth } from "../../middlewares";
import { AuthRequest } from "../../utils/apiInterface";
import { onSend_CatchResponse, onSend_ErrorResponse, onSend_SuccessResponse, onParse_PaginationQuery } from "../../utils/helper";
import { apiMessage } from "../../utils/apiMessage";
import httpStatus from "http-status";

const route = express.Router();

const postCreateSchema = Joi.object({
    text: Joi.string().min(1).max(2000).required(),
    providerMovieId: Joi.number().integer().optional().allow(null),
    visibility: Joi.string().valid("PUBLIC", "FOLLOWERS", "PRIVATE").default("PUBLIC"),
});

const postUpdateSchema = Joi.object({
    text: Joi.string().min(1).max(2000).required(),
});

const commentSchema = Joi.object({
    body: Joi.string().min(1).max(1000).required(),
});

function populatePost(query: any) {
    return query.populate("authorId", "username displayName avatarUrl");
}

function formatPost(post: any, currentUserId?: string) {
    const author = post.authorId as any;
    return {
        _id: post._id,
        id: post._id,
        authorId: author?.username ?? "",
        author: {
            username: author?.username ?? "",
            displayName: author?.displayName ?? "",
            avatarUrl: author?.avatarUrl ?? "",
        },
        text: post.text,
        providerMovieId: post.providerMovieId ?? null,
        visibility: post.visibility,
        likes: post.likeCount ?? 0,
        liked: post.liked ?? false,
        comments: post.commentCount ?? 0,
        commentCount: post.commentCount ?? 0,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
    };
}

/** GET /feed/following */
route.get("/feed/following", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const { limit, skip } = onParse_PaginationQuery(req.query);

        const follows = await FollowModel.find({ followerId: req.user._id }).select("followingId").lean();
        const followingIds = follows.map((f) => f.followingId);
        // Include own posts as well
        const authorIds = [...followingIds, new mongoose.Types.ObjectId(req.user._id)];

        const posts = await populatePost(
            PostModel.find({ authorId: { $in: authorIds }, deletedAt: null })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
        ).lean();

        // Attach like counts + liked status
        const postIds = posts.map((p: any) => p._id);
        const [likeCounts, userLikes] = await Promise.all([
            LikeModel.aggregate([
                { $match: { targetType: "POST", targetId: { $in: postIds } } },
                { $group: { _id: "$targetId", count: { $sum: 1 } } },
            ]),
            LikeModel.find({ userId: req.user._id, targetType: "POST", targetId: { $in: postIds } }).select("targetId").lean(),
        ]);
        const likeMap: Record<string, number> = {};
        likeCounts.forEach((l: any) => { likeMap[l._id.toString()] = l.count; });
        const likedSet = new Set(userLikes.map((l) => l.targetId.toString()));

        const commentCounts = await CommentModel.aggregate([
            { $match: { postId: { $in: postIds }, deletedAt: null } },
            { $group: { _id: "$postId", count: { $sum: 1 } } },
        ]);
        const commentMap: Record<string, number> = {};
        commentCounts.forEach((c: any) => { commentMap[c._id.toString()] = c.count; });

        const formatted = posts.map((p: any) => formatPost({
            ...p,
            likeCount: likeMap[p._id.toString()] ?? 0,
            liked: likedSet.has(p._id.toString()),
            commentCount: commentMap[p._id.toString()] ?? 0,
        }));

        return onSend_SuccessResponse(res, formatted, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /posts/public — public discovery feed */
route.get("/public", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const { limit, skip } = onParse_PaginationQuery(req.query);

        const posts = await populatePost(
            PostModel.find({ visibility: "PUBLIC", deletedAt: null })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
        ).lean();

        const postIds = posts.map((p: any) => p._id);
        const likeCounts = await LikeModel.aggregate([
            { $match: { targetType: "POST", targetId: { $in: postIds } } },
            { $group: { _id: "$targetId", count: { $sum: 1 } } },
        ]);
        const likeMap: Record<string, number> = {};
        likeCounts.forEach((l: any) => { likeMap[l._id.toString()] = l.count; });

        let likedSet = new Set<string>();
        if (req.user) {
            const userLikes = await LikeModel.find({ userId: req.user._id, targetType: "POST", targetId: { $in: postIds } }).select("targetId").lean();
            likedSet = new Set(userLikes.map((l) => l.targetId.toString()));
        }

        const commentCounts = await CommentModel.aggregate([
            { $match: { postId: { $in: postIds }, deletedAt: null } },
            { $group: { _id: "$postId", count: { $sum: 1 } } },
        ]);
        const commentMap: Record<string, number> = {};
        commentCounts.forEach((c: any) => { commentMap[c._id.toString()] = c.count; });

        const formatted = posts.map((p: any) => formatPost({
            ...p,
            likeCount: likeMap[p._id.toString()] ?? 0,
            liked: likedSet.has(p._id.toString()),
            commentCount: commentMap[p._id.toString()] ?? 0,
        }));

        return onSend_SuccessResponse(res, formatted, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** POST / — create post */
route.post("/", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const { error, value } = postCreateSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const post = await PostModel.create({ ...value, authorId: req.user._id });
        const populated = await populatePost(PostModel.findById(post._id)).lean();

        return onSend_SuccessResponse(res, formatPost(populated), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /:postId */
route.get("/:postId", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.postId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid post ID.");
        }
        const post = await populatePost(PostModel.findOne({ _id: req.params.postId, deletedAt: null })).lean();
        if (!post) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Post not found.");

        const likeCount = await LikeModel.countDocuments({ targetType: "POST", targetId: post._id });
        const commentCount = await CommentModel.countDocuments({ postId: post._id, deletedAt: null });
        let liked = false;
        if (req.user) {
            liked = Boolean(await LikeModel.findOne({ userId: req.user._id, targetType: "POST", targetId: post._id }));
        }

        return onSend_SuccessResponse(res, formatPost({ ...post, likeCount, liked, commentCount }), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** PATCH /:postId */
route.patch("/:postId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.postId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid post ID.");
        }

        const { error, value } = postUpdateSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const post = await PostModel.findOne({ _id: req.params.postId, deletedAt: null }).lean();
        if (!post) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Post not found.");
        if (post.authorId.toString() !== req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.FORBIDDEN, apiMessage.unauthorized);
        }

        const updated = await populatePost(
            PostModel.findByIdAndUpdate(req.params.postId, { $set: { text: value.text } }, { new: true })
        ).lean();

        return onSend_SuccessResponse(res, formatPost(updated), apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /:postId */
route.delete("/:postId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.postId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid post ID.");
        }

        const post = await PostModel.findOne({ _id: req.params.postId, deletedAt: null }).lean();
        if (!post) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Post not found.");
        if (post.authorId.toString() !== req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.FORBIDDEN, apiMessage.unauthorized);
        }

        await PostModel.findByIdAndUpdate(req.params.postId, { $set: { deletedAt: new Date() } });
        return onSend_SuccessResponse(res, null, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** POST /:postId/like */
route.post("/:postId/like", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.postId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid post ID.");
        }

        await LikeModel.findOneAndUpdate(
            { userId: req.user._id, targetType: "POST", targetId: req.params.postId },
            { userId: req.user._id, targetType: "POST", targetId: req.params.postId },
            { upsert: true, new: true }
        );
        return onSend_SuccessResponse(res, { liked: true }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /:postId/like */
route.delete("/:postId/like", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        await LikeModel.deleteOne({ userId: req.user._id, targetType: "POST", targetId: req.params.postId });
        return onSend_SuccessResponse(res, { liked: false }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /:postId/comments */
route.get("/:postId/comments", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.postId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid post ID.");
        }
        const { limit, skip } = onParse_PaginationQuery(req.query);
        const comments = await CommentModel.find({ postId: req.params.postId, deletedAt: null })
            .sort({ createdAt: 1 })
            .skip(skip)
            .limit(limit)
            .populate("authorId", "username displayName avatarUrl")
            .lean();

        return onSend_SuccessResponse(res, comments, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** POST /:postId/comments */
route.post("/:postId/comments", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.postId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid post ID.");
        }

        const { error, value } = commentSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const post = await PostModel.findOne({ _id: req.params.postId, deletedAt: null }).lean();
        if (!post) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Post not found.");

        const comment = await CommentModel.create({
            postId: req.params.postId,
            authorId: req.user._id,
            body: value.body,
        });
        const populated = await CommentModel.findById(comment._id)
            .populate("authorId", "username displayName avatarUrl")
            .lean();

        return onSend_SuccessResponse(res, populated, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

// ─── Comment edit / delete ────────────────────────────────────────────────────
// Mounted under /api/v1/comments/:commentId via app.use("/api/v1/comments", ...)

/** PATCH /:commentId */
route.patch("/:commentId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.commentId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid comment ID.");
        }

        const { error, value } = commentSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const comment = await CommentModel.findOne({ _id: req.params.commentId, deletedAt: null }).lean();
        if (!comment) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Comment not found.");
        if (comment.authorId.toString() !== req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.FORBIDDEN, apiMessage.unauthorized);
        }

        const updated = await CommentModel.findByIdAndUpdate(
            req.params.commentId,
            { $set: { body: value.body } },
            { new: true }
        ).populate("authorId", "username displayName avatarUrl").lean();

        return onSend_SuccessResponse(res, updated, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /:commentId */
route.delete("/:commentId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.commentId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid comment ID.");
        }

        const comment = await CommentModel.findOne({ _id: req.params.commentId, deletedAt: null }).lean();
        if (!comment) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Comment not found.");
        if (comment.authorId.toString() !== req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.FORBIDDEN, apiMessage.unauthorized);
        }

        await CommentModel.findByIdAndUpdate(req.params.commentId, { $set: { deletedAt: new Date() } });
        return onSend_SuccessResponse(res, null, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

export default route;
