/*************************************************
 * CineCircle
 * PostModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    providerMovieId: {
      type: Number,
      default: null,
    },
    visibility: {
      type: String,
      enum: ["PUBLIC", "FOLLOWERS", "PRIVATE"],
      default: "PUBLIC",
    },
    deletedAt: {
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

schema.index({ authorId: 1, createdAt: -1 });
schema.index({ createdAt: -1 });
schema.index({ deletedAt: 1 });

const PostModel = mongoose.model("postmodels", schema);
export default PostModel;
