/*************************************************
 * CineCircle
 * NotificationModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
    },
    type: {
      type: String,
      enum: ["FOLLOW", "LIKE", "COMMENT", "REPOST", "MENTION"],
      required: true,
    },
    entityType: {
      type: String,
      enum: ["USER", "POST", "REVIEW", "COMMENT"],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    readAt: {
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

schema.index({ recipientId: 1, createdAt: -1 });
schema.index({ recipientId: 1, readAt: 1, createdAt: -1 });

const NotificationModel = mongoose.model("notificationmodels", schema);
export default NotificationModel;
