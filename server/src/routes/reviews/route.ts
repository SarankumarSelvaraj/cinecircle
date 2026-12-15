/*************************************************
 * CineCircle
 * route.ts (reviews)
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Response } from "express";
import mongoose from "mongoose";
import Joi from "joi";
import ReviewModel from "../../model/ReviewModel";
import LikeModel from "../../model/LikeModel";
import { auth, optionalAuth } from "../../middlewares";
import { AuthRequest } from "../../utils/apiInterface";
import { onSend_CatchResponse, onSend_ErrorResponse, onSend_SuccessResponse, onParse_PaginationQuery } from "../../utils/helper";
import { apiMessage } from "../../utils/apiMessage";
import httpStatus from "http-status";

const route = express.Router();

const createSchema = Joi.object({
    providerMovieId: Joi.number().integer().required(),
    rating: Joi.number().min(0.5).max(5).required(),
    title: Joi.string().max(100).allow("").optional(),
    body: Joi.string().min(1).max(4000).required(),
    containsSpoilers: Joi.boolean().default(false),
});

const updateSchema = Joi.object({
    rating: Joi.number().min(0.5).max(5).optional(),
    title: Joi.string().max(100).allow("").optional(),
    body: Joi.string().min(1).max(4000).optional(),
    containsSpoilers: Joi.boolean().optional(),
});

/** POST / — create review */
route.post("/", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const { error, value } = createSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const existing = await ReviewModel.findOne({ userId: req.user._id, providerMovieId: value.providerMovieId });
        if (existing) return onSend_ErrorResponse(res, httpStatus.CONFLICT, "You already reviewed this film.");

        const review = await ReviewModel.create({ ...value, userId: req.user._id });
        const populated = await ReviewModel.findById(review._id).populate("userId", "username displayName avatarUrl").lean();

        return onSend_SuccessResponse(res, populated, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** PATCH /:reviewId */
route.patch("/:reviewId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        if (!mongoose.Types.ObjectId.isValid(req.params.reviewId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid review ID.");
        }

        const { error, value } = updateSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const review = await ReviewModel.findById(req.params.reviewId).lean();
        if (!review) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Review not found.");
        if (review.userId.toString() !== req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.FORBIDDEN, apiMessage.unauthorized);
        }

        const updated = await ReviewModel.findByIdAndUpdate(req.params.reviewId, { $set: value }, { new: true })
            .populate("userId", "username displayName avatarUrl")
            .lean();

        return onSend_SuccessResponse(res, updated, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /:reviewId */
route.delete("/:reviewId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        if (!mongoose.Types.ObjectId.isValid(req.params.reviewId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid review ID.");
        }

        const review = await ReviewModel.findById(req.params.reviewId).lean();
        if (!review) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Review not found.");
        if (review.userId.toString() !== req.user._id) {
            return onSend_ErrorResponse(res, httpStatus.FORBIDDEN, apiMessage.unauthorized);
        }

        await ReviewModel.findByIdAndDelete(req.params.reviewId);
        return onSend_SuccessResponse(res, null, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** GET /movie/:providerMovieId — reviews for a movie */
route.get("/movie/:providerMovieId", optionalAuth(), async (req: AuthRequest, res: Response) => {
    try {
        const id = Number(req.params.providerMovieId);
        if (!Number.isFinite(id)) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid movie ID.");

        const { limit, skip } = onParse_PaginationQuery(req.query);
        const reviews = await ReviewModel.find({ providerMovieId: id })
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

/** POST /:reviewId/like */
route.post("/:reviewId/like", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.reviewId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid review ID.");
        }
        await LikeModel.findOneAndUpdate(
            { userId: req.user._id, targetType: "REVIEW", targetId: req.params.reviewId },
            { userId: req.user._id, targetType: "REVIEW", targetId: req.params.reviewId },
            { upsert: true, new: true }
        );
        return onSend_SuccessResponse(res, { liked: true }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /:reviewId/like */
route.delete("/:reviewId/like", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        await LikeModel.deleteOne({ userId: req.user._id, targetType: "REVIEW", targetId: req.params.reviewId });
        return onSend_SuccessResponse(res, { liked: false }, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

export default route;
