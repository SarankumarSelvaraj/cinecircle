/*************************************************
 * CineCircle
 * CommentModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "postmodels",
      required: true,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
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

schema.index({ postId: 1, createdAt: 1 });
schema.index({ authorId: 1, createdAt: -1 });

const CommentModel = mongoose.model("commentmodels", schema);
export default CommentModel;
