import { getAccessToken, setAccessToken, getRefreshToken, setRefreshToken, setCurrentUser, clearAuth } from "@/lib/auth/token-store";
import { refreshTokens } from "@/lib/api/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

let refreshPromise: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  const rt = getRefreshToken();
  if (!rt) return null;
  try {
    const data = await refreshTokens(rt);
    setAccessToken(data.accessToken, data.accessTokenExpiresAt);
    setRefreshToken(data.refreshToken, data.refreshTokenExpiresAt);
    setCurrentUser(data.userData);
    return data.accessToken;
  } catch {
    clearAuth();
    return null;
  }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let token = getAccessToken();

  // If there's no valid access token but we have a refresh token, refresh before sending an unauthenticated request
  if (!token && getRefreshToken()) {
    refreshPromise ??= doRefresh().finally(() => { refreshPromise = null; });
    token = await refreshPromise;
  }

  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (res.status === 401) {
    // Multiple calls can 401 at once on expiry — only refresh once, let the rest wait on it.
    refreshPromise ??= doRefresh().finally(() => { refreshPromise = null; });
    const newToken = await refreshPromise;

    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(`${API_URL}${path}`, { ...init, headers });
    } else if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }

  return res;
}

// Every endpoint (confirmed live against GET /products) wraps its payload in
// this envelope instead of returning the array/object directly — so every
// call site needs to unwrap `.data`, not just auth.ts.
export interface ApiEnvelope<T> {
  status: number;
  success: boolean;
  message: string;
  data: T;
  pagination?: { total: number; page: number; limit: number; totalPages: number };
}

export async function apiJson<T>(
  path: string,
  init: RequestInit = {},
  errorMessage = "Request failed",
): Promise<T> {
  const res = await apiFetch(path, init);
  if (!res.ok) throw new Error(errorMessage);
  const json: ApiEnvelope<T> = await res.json();
  return json.data;
}

// Returns the full envelope (use when you need `pagination`).
export async function apiEnvelope<T>(
  path: string,
  init: RequestInit = {},
  errorMessage = "Request failed",
): Promise<ApiEnvelope<T>> {
  const res = await apiFetch(path, init);
  if (!res.ok) throw new Error(errorMessage);
  return res.json();
}

// List endpoints paginate (default limit 20), so a single call silently drops
// everything past the first page. This walks every page and returns them all.
// Fine for a shop-sized catalogue; switch the page to server-side paging if a
// list ever grows into the thousands.
export async function apiJsonAll<T>(
  path: string,
  errorMessage = "Request failed",
  pageSize = 100,
  maxPages = 50,
): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  const all: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const env = await apiEnvelope<T[]>(`${path}${sep}page=${page}&limit=${pageSize}`, {}, errorMessage);
    const rows = Array.isArray(env.data) ? env.data : [];
    all.push(...rows);
    totalPages = env.pagination?.totalPages ?? 1;
    // Stop early if the server returned nothing, so a bad pagination block
    // can never loop forever.
    if (rows.length === 0) break;
    page += 1;
  } while (page <= totalPages && page <= maxPages);
  return all;
}