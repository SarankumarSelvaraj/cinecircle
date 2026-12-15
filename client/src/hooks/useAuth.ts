/*************************************************
 * CineCircle
 * useAuth.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { useState, useEffect } from "react";
import { IUser } from "../entities";

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function useAuth() {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on mount
    setLoading(false);
  }, []);

  return {
    user,
    setUser,
    loading,
    isAuthenticated: !!user,
  };
}
