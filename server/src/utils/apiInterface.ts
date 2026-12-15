/*************************************************
 * CineCircle
 * apiInterface.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import { Request } from "express";

export interface AuthRequest extends Request {
  user?: {
    _id: string;
    emailId: string;
    username: string;
    role: string;
  };
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T | null;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    hasMore?: boolean;
    nextCursor?: string | null;
  };
}

export interface TokenPayload {
  userId: string;
  emailId: string;
  role: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
