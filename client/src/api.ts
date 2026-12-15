/*************************************************
 * CineCircle
 * api.ts
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

const baseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
let accessToken: string | null = null;
let refreshFlight: Promise<boolean> | null = null;
let sessionPromise: Promise<{ id: string; username: string; displayName: string; bio: string; avatarUrl: string; favoriteGenres: number[]; preferredLanguages: string[] }> | null = null;

export const apiConfigured = Boolean(baseUrl);
export const setAccessToken = (token: string | null) => { accessToken = token; };

async function rotateAccessToken(): Promise<boolean> {
  if (!refreshFlight) {
    refreshFlight = (async () => {
      try {
        const response = await fetch(`${baseUrl}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (!response.ok) return false;
        const payload = await response.json() as { success?: boolean; data?: { accessToken?: string } };
        if (!payload.success || !payload.data?.accessToken) return false;
        setAccessToken(payload.data.accessToken);
        return true;
      } catch { return false; }
    })().finally(() => { refreshFlight = null; });
  }
  return refreshFlight;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!baseUrl) throw new Error("The CineCircle API is not configured.");
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const isAuthEndpoint = path.includes("/auth/login") || path.includes("/auth/register") || path.includes("/auth/refresh");

  const send = () => fetch(`${baseUrl}${path}`, { ...options, headers, credentials: "include" });

  let response: Response;
  try {
    response = await send();
    if (response.status === 401 && accessToken && !isAuthEndpoint) {
      const refreshed = await rotateAccessToken();
      if (refreshed) {
        headers.set("Authorization", `Bearer ${accessToken}`);
        response = await send();
      }
    }
  } catch {
    throw new Error("CineCircle could not reach the API. Check your connection and try again.");
  }

  if (response.status === 204) return undefined as T;

  const payload = await response.json() as { success?: boolean; data?: T; error?: { message?: string }; message?: string };

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.error?.message ?? (payload as any).message ?? "Something went wrong. Please try again."
    );
  }

  return payload.data as T;
}

/** Attempt to restore a session from the refresh cookie. Throws if no session. */
export async function restoreSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const refreshed = await rotateAccessToken();
      if (!refreshed) throw new Error("No active session.");
      return apiRequest<{ id: string; username: string; displayName: string; bio: string; avatarUrl: string; favoriteGenres: number[]; preferredLanguages: string[] }>("/auth/me");
    })().catch((err: unknown) => { sessionPromise = null; throw err; });
  }
  return sessionPromise;
}
