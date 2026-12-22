/*************************************************
 * CineCircle
 * baseApi.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getAccessToken } from "../hooks/useAuth";

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1",
  credentials: "include",
  prepareHeaders: (headers) => {
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    headers.set("Content-Type", "application/json");
    return headers;
  },
});

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["User", "Movie", "Review", "Post", "Comment", "Watchlist", "Follow", "AiHistory"],
  endpoints: () => ({}),
});
