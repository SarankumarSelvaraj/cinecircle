/*************************************************
 * CineCircle
 * LikeModel.ts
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
    targetType: {
      type: String,
      enum: ["POST", "REVIEW", "COMMENT"],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
      currentTime: () => {
        const date = new Date();
        return new Date(date.getTime() + date.getTimezoneOffset() * 60 * 1000 * -1);
      },
    },
  }
);

schema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
schema.index({ targetType: 1, targetId: 1, createdAt: -1 });

const LikeModel = mongoose.model("likemodels", schema);
export default LikeModel;
