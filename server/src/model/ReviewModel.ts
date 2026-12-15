/*************************************************
 * CineCircle
 * ReviewModel.ts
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
    rating: {
      type: Number,
      required: true,
      min: 0.5,
      max: 5,
    },
    title: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    containsSpoilers: {
      type: Boolean,
      default: false,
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
schema.index({ providerMovieId: 1, createdAt: -1 });
schema.index({ userId: 1, createdAt: -1 });

const ReviewModel = mongoose.model("reviewmodels", schema);
export default ReviewModel;
