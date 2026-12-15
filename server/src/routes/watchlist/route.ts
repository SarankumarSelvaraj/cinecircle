/*************************************************
 * CineCircle
 * route.ts (watchlist)
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Response } from "express";
import mongoose from "mongoose";
import Joi from "joi";
import WatchlistModel from "../../model/WatchlistModel";
import { auth } from "../../middlewares";
import { AuthRequest } from "../../utils/apiInterface";
import { onSend_CatchResponse, onSend_ErrorResponse, onSend_SuccessResponse, onParse_PaginationQuery } from "../../utils/helper";
import { apiMessage } from "../../utils/apiMessage";
import httpStatus from "http-status";

const route = express.Router();

const addSchema = Joi.object({
    providerMovieId: Joi.number().integer().required(),
    status: Joi.string().valid("WANT_TO_WATCH", "WATCHED").default("WANT_TO_WATCH"),
});

const updateSchema = Joi.object({
    status: Joi.string().valid("WANT_TO_WATCH", "WATCHED").required(),
});

/** GET / — list own watchlist */
route.get("/", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const { limit, skip } = onParse_PaginationQuery(req.query);
        const statusFilter = req.query.status as string | undefined;
        const filter: any = { userId: req.user._id };
        if (statusFilter === "WANT_TO_WATCH" || statusFilter === "WATCHED") filter.status = statusFilter;

        const items = await WatchlistModel.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        return onSend_SuccessResponse(res, items, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** POST / — add or update (upsert) */
route.post("/", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        const { error, value } = addSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const update: any = { status: value.status };
        if (value.status === "WATCHED") update.watchedAt = new Date();

        const item = await WatchlistModel.findOneAndUpdate(
            { userId: req.user._id, providerMovieId: value.providerMovieId },
            { $set: update, $setOnInsert: { userId: req.user._id, providerMovieId: value.providerMovieId } },
            { upsert: true, new: true }
        ).lean();

        return onSend_SuccessResponse(res, item, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** PATCH /:itemId — change status */
route.patch("/:itemId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        if (!mongoose.Types.ObjectId.isValid(req.params.itemId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid watchlist item ID.");
        }

        const { error, value } = updateSchema.validate(req.body, { abortEarly: false });
        if (error) return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, error.details.map((d) => d.message).join(", "));

        const item = await WatchlistModel.findOne({ _id: req.params.itemId, userId: req.user._id }).lean();
        if (!item) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Watchlist item not found.");

        const update: any = { status: value.status };
        if (value.status === "WATCHED") update.watchedAt = new Date();

        const updated = await WatchlistModel.findByIdAndUpdate(req.params.itemId, { $set: update }, { new: true }).lean();
        return onSend_SuccessResponse(res, updated, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

/** DELETE /:itemId */
route.delete("/:itemId", auth(), async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) return onSend_ErrorResponse(res, httpStatus.UNAUTHORIZED, apiMessage.tokenAuthenticate);

        if (!mongoose.Types.ObjectId.isValid(req.params.itemId)) {
            return onSend_ErrorResponse(res, httpStatus.BAD_REQUEST, "Invalid watchlist item ID.");
        }

        const item = await WatchlistModel.findOne({ _id: req.params.itemId, userId: req.user._id }).lean();
        if (!item) return onSend_ErrorResponse(res, httpStatus.NOT_FOUND, "Watchlist item not found.");

        await WatchlistModel.findByIdAndDelete(req.params.itemId);
        return onSend_SuccessResponse(res, null, apiMessage.success);
    } catch (error) {
        onSend_CatchResponse(res, error);
    }
});

export default route;
