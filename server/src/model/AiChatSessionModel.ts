/*************************************************
 * CineCircle
 * AiChatSessionModel.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import mongoose from "mongoose";

/**
 * Stores per-user AI chat history.
 * Each document belongs to one user and holds an ordered list of messages.
 * Messages are capped at MAX_MESSAGES (100) — oldest entries are trimmed on write.
 */

const MAX_MESSAGES = 100;

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 4000,
    },
    // Optional movie context snapshot stored with the user turn for display
    movieContextTitle: {
      type: String,
      default: null,
    },
  },
  { _id: true, timestamps: { createdAt: "createdAt", updatedAt: false } }
);

const aiChatSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "usermodels",
      required: true,
      unique: true, // one session document per user
      index: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const AiChatSessionModel = mongoose.model("aichatsessions", aiChatSessionSchema);
export default AiChatSessionModel;
export { MAX_MESSAGES };
