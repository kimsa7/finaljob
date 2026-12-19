import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authTokens, userProfile, type UserProfile } from '@job1838/contracts';
import {
  ApiClientError,
  apiFetch,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  storeTokens,
} from './api';

/** Single-flight refresh: concurrent 401s share one rotation call. */
let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  refreshPromise ??= (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;
    try {
      const tokens = await apiFetch('/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        schema: authTokens,
      });
      storeTokens(tokens);
      return true;
    } catch {
      clearTokens();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

/** Authenticated fetch with one automatic refresh-and-retry on 401. */
export async function authedFetch<T>(
  path: string,
  opts: Parameters<typeof apiFetch<T>>[1] = {},
): Promise<T> {
  try {
    return await apiFetch(path, { ...opts, token: getAccessToken() });
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401 && (await tryRefresh())) {
      return apiFetch(path, { ...opts, token: getAccessToken() });
    }
    throw err;
  }
}

export function useSession() {
  const hasToken = typeof window !== 'undefined' && getAccessToken() !== null;
  return useQuery<UserProfile>({
    queryKey: ['session'],
    queryFn: () => authedFetch('/me', { schema: userProfile }),
    enabled: hasToken,
    retry: false,
    staleTime: 60_000,
  });
}

export function useLogout(): () => void {
  const queryClient = useQueryClient();
  return () => {
    clearTokens();
    queryClient.clear();
  };
}