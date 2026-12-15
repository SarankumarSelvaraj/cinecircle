/*************************************************
 * CineCircle
 * WatchlistModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
    },
    providerMovieId: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["WANT_TO_WATCH", "WATCHED"],
      default: "WANT_TO_WATCH",
    },
    watchedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: {
      currentTime: () => {
        const date = new Date();
        return new Date(date.getTime() + date.getTimezoneOffset() * 60 * 1000 * -1);
      },
    },
  }
);

schema.index({ userId: 1, providerMovieId: 1 }, { unique: true });
schema.index({ userId: 1, status: 1, createdAt: -1 });

const WatchlistModel = mongoose.model("watchlistmodels", schema);
export default WatchlistModel;
