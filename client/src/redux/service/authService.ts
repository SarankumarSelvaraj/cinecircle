/*************************************************
 * CineCircle
 * authService.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { baseApi } from "../baseApi";
import { IUser } from "../../entities";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  displayName: string;
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: IUser;
    accessToken: string;
  };
}

export interface MeResponse {
  success: boolean;
  data: IUser;
}

export const authService = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["User"],
    }),

    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (data) => ({
        url: "/auth/register",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),

    logout: builder.mutation<void, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      invalidatesTags: ["User", "Watchlist", "Follow"],
    }),

    me: builder.query<MeResponse, void>({
      query: () => "/auth/me",
      providesTags: ["User"],
    }),

    refreshSession: builder.mutation<AuthResponse, void>({
      query: () => ({
        url: "/auth/refresh",
        method: "POST",
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useMeQuery,
  useLazyMeQuery,
  useRefreshSessionMutation,
} = authService;
