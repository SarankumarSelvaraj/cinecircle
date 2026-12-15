/*************************************************
 * CineCircle
 * route.ts (comments — edit / delete)
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Response } from "express";
import mongoose from "mongoose";
import Joi from "joi";
import CommentModel from "../../model/CommentModel";
import { auth } from "../../middlewares";
import { AuthRequest } from "../../utils/apiInterface";
import { onSend_CatchResponse, onSend_ErrorResponse, onSend_SuccessResponse } from "../../utils/helper";
import { apiMessage } from "../../utils/apiMessage";
import httpStatus from "http-status";

const route = express.Router();

const commentUpdateSchema = Joi.object({
    body: Joi.string().min(1).max(1000).required(),
});

/** PATCH /comments/:commentId */
route.patch("/:commentId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);
        if (!mongoose.Types.ObjectId.isValid(req.params.commentId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid comment ID.");
        }

        const { error, value } = commentUpdateSchema.validate(req.body, { abortEarly: false });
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

/** DELETE /comments/:commentId */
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
