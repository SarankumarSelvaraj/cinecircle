/*************************************************
 * CineCircle
 * ai/route.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import express, { Response } from "express";
import axios, { AxiosError } from "axios";
import Joi from "joi";
import config from "../../config/config";
import { ApiError } from "../../utils/apiError";
import { auth, optionalAuth } from "../../middlewares/auth";
import { AuthRequest } from "../../utils/apiInterface";
import AiChatSessionModel, { MAX_MESSAGES } from "../../model/AiChatSessionModel";

const route = express.Router();

// ─── Types ────────────────────────────────────────────────────────────────────

interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface GroqChoice {
  message: { role: string; content: string };
  finish_reason: string;
}

interface GroqResponse {
  choices: GroqChoice[];
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

// ─── System prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are CineCircle AI, a friendly and knowledgeable film companion built into CineCircle — a movie discovery and community platform.

Your personality:
- Enthusiastic about cinema across all genres, languages, and eras.
- Warm and conversational — like talking to a knowledgeable film friend.
- Concise but rich: give meaningful recommendations with brief reasons.

Your capabilities:
- Recommend movies by mood, genre, language, director, or theme.
- Discuss films, directors, actors, and cinematography.
- Help users decide what to watch next.
- Explain plot points, themes, and film techniques.
- Suggest similar films to ones a user enjoyed.
- Surface hidden gems and regional cinema (especially Indian regional films).

Rules:
- Keep responses under 300 words unless a detailed explanation is genuinely needed.
- When recommending movies, give 3–5 options with a one-sentence reason each.
- Never invent fake movie titles or false plot details.
- If asked about something outside movies/cinema, politely redirect to film topics.
- Do not discuss harmful or explicit content.
- Always be honest if you are uncertain about a fact.`;

// ─── Validation ───────────────────────────────────────────────────────────────

const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(1000).required(),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid("user", "assistant").required(),
        content: Joi.string().max(2000).required(),
      })
    )
    .max(20)
    .default([]),
  movieContext: Joi.object({
    title: Joi.string().max(200).optional(),
    year: Joi.number().optional(),
    genres: Joi.array().items(Joi.string()).optional(),
    director: Joi.string().max(200).optional(),
    overview: Joi.string().max(1000).optional(),
  }).optional(),
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function groqApiKey(): string {
  if (!config.groq.apiKey) {
    throw new ApiError(
      503,
      "AI chat is unavailable — no Groq API key is configured.",
      true
    );
  }
  return config.groq.apiKey;
}

/** Persist a user+assistant exchange to the user's session document. */
async function persistMessages(
  userId: string,
  userContent: string,
  assistantContent: string,
  movieContextTitle?: string
) {
  const newMessages = [
    {
      role: "user" as const,
      content: userContent,
      movieContextTitle: movieContextTitle ?? null,
    },
    {
      role: "assistant" as const,
      content: assistantContent,
      movieContextTitle: null,
    },
  ];

  await AiChatSessionModel.findOneAndUpdate(
    { userId },
    {
      // Push the two new messages then trim the array to the last MAX_MESSAGES entries
      $push: {
        messages: {
          $each: newMessages,
          $slice: -MAX_MESSAGES,
        },
      },
    },
    { upsert: true, new: false }
  );
}

// ─── GET /api/v1/ai/history ───────────────────────────────────────────────────

route.get("/history", auth(), async (req: AuthRequest, res: Response, next: Function) => {
  try {
    const userId = req.user!._id;

    const session = await AiChatSessionModel.findOne({ userId }).lean();

    const messages = session?.messages ?? [];

    return res.status(200).json({
      success: true,
      data: { messages },
    });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/v1/ai/history ────────────────────────────────────────────────

route.delete("/history", auth(), async (req: AuthRequest, res: Response, next: Function) => {
  try {
    const userId = req.user!._id;

    await AiChatSessionModel.findOneAndUpdate(
      { userId },
      { $set: { messages: [] } },
      { upsert: false }
    );

    return res.status(200).json({
      success: true,
      data: null,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/v1/ai/chat ─────────────────────────────────────────────────────

route.post("/chat", optionalAuth(), async (req: AuthRequest, res: Response, next: Function) => {
  try {
    const { error, value } = chatSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return next(new ApiError(400, error.details.map((d) => d.message).join("; "), true));
    }

    const { message, history, movieContext } = value as {
      message: string;
      history: Array<{ role: "user" | "assistant"; content: string }>;
      movieContext?: {
        title?: string;
        year?: number;
        genres?: string[];
        director?: string;
        overview?: string;
      };
    };

    // Build system prompt — inject movie context when the user is on a movie page
    let systemContent = SYSTEM_PROMPT;
    if (movieContext?.title) {
      systemContent += `\n\nThe user is currently viewing: "${movieContext.title}"${movieContext.year ? ` (${movieContext.year})` : ""}`;
      if (movieContext.director) systemContent += `, directed by ${movieContext.director}`;
      if (movieContext.genres?.length) systemContent += `, genres: ${movieContext.genres.join(", ")}`;
      if (movieContext.overview) systemContent += `.\nPlot summary: ${movieContext.overview}`;
    }

    // Keep at most the last 10 conversation turns (20 messages) to stay within token limits
    const trimmedHistory = history.slice(-20);

    const messages: GroqMessage[] = [
      { role: "system", content: systemContent },
      ...trimmedHistory,
      { role: "user", content: message },
    ];

    // Call Groq Chat Completions API
    const groqResponse = await axios.post<GroqResponse>(
      `${config.groq.baseUrl}/chat/completions`,
      {
        model: config.groq.model,
        messages,
        max_tokens: 512,
        temperature: 0.7,
        top_p: 0.9,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey()}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    const reply = groqResponse.data.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new ApiError(502, "The AI returned an empty response. Please try again.", true);
    }

    // Persist the exchange for authenticated users (fire-and-forget; never block the response)
    if (req.user?._id) {
      persistMessages(req.user._id, message, reply, movieContext?.title).catch(() => {
        // Non-critical — log silently, don't fail the request
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        reply,
        usage: groqResponse.data.usage ?? null,
      },
    });
  } catch (err) {
    if (err instanceof ApiError) return next(err);

    const axiosErr = err as AxiosError<{ error?: { message?: string } }>;
    if (axiosErr.isAxiosError) {
      const status = axiosErr.response?.status;
      const groqMsg = axiosErr.response?.data?.error?.message;

      if (status === 429) {
        return next(
          new ApiError(429, "The AI is busy right now. Please wait a moment and try again.", true)
        );
      }
      if (status === 401) {
        return next(
          new ApiError(503, "AI chat is unavailable — invalid Groq API key.", true)
        );
      }
      return next(
        new ApiError(502, groqMsg ?? "Could not reach the AI service. Please try again.", true)
      );
    }

    next(err);
  }
});

export default route;
