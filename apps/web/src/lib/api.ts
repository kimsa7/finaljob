import type { ApiErrorBody, AuthTokens, ErrorCode, SessionUser } from '@job1838/contracts';
import type { ZodType } from 'zod';

/**
 * Browser calls are same-origin (`/api/v1` → Next rewrite → API), so no CORS
 * and no public URL baked into the client bundle. Server-side renders call the
 * API directly via API_URL. NEXT_PUBLIC_API_URL remains an explicit override.
 */
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window === 'undefined'
    ? `${process.env.API_URL ?? 'http://localhost:4000'}/api/v1`
    : '/api/v1');

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

interface ApiOptions<T> extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Validate the response against the shared contract before it reaches the UI. */
  schema?: ZodType<T>;
  token?: string | null;
}

export async function apiFetch<T>(
  path: string,
  { body, schema, token, headers, ...init }: ApiOptions<T> = {},
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let code: ErrorCode = 'INTERNAL';
    let message = res.statusText;
    let details: unknown;
    try {
      const parsed = (await res.json()) as ApiErrorBody;
      code = parsed.error.code;
      message = parsed.error.message;
      details = parsed.error.details;
    } catch {
      // Non-JSON error body (proxy/gateway) — keep the HTTP status fallback.
    }
    throw new ApiClientError(res.status, code, message, details);
  }

  const data: unknown = res.status === 204 ? undefined : await res.json();
  return schema ? schema.parse(data) : (data as T);
}

/* Client-side token store (Phase 1). Portal auth provider adds refresh rotation. */
const ACCESS_KEY = 'job1838.accessToken';
const REFRESH_KEY = 'job1838.refreshToken';
const USER_KEY = 'job1838.user';

export function storeTokens(tokens: AuthTokens): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  window.localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function clearTokens(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export function storeSessionUser(user: SessionUser): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}