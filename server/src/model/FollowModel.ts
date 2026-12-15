/*************************************************
 * CineCircle
 * FollowModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    followerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
    },
    followingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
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

schema.index({ followerId: 1, followingId: 1 }, { unique: true });
schema.index({ followingId: 1, createdAt: -1 });
schema.index({ followerId: 1, createdAt: -1 });

const FollowModel = mongoose.model("followmodels", schema);
export default FollowModel;
