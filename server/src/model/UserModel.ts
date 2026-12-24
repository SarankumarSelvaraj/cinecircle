/*************************************************
 * CineCircle
 * UserModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      minlength: 3,
      maxlength: 24,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    emailId: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    bio: {
      type: String,
      default: "",
      maxlength: 180,
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    favoriteGenres: {
      type: [Number],
      default: [],
    },
    preferredLanguages: {
      type: [String],
      default: [],
    },
    profileVisibility: {
      type: String,
      enum: ["PUBLIC", "PRIVATE"],
      default: "PUBLIC",
    },
    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordResetToken: {
      type: String,
      default: null,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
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



const UserModel = mongoose.model("usermodels", schema);
export default UserModel;
