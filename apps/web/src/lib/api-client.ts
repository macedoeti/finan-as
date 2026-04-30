'use client';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
const ACCESS_TOKEN_KEY = 'auth.accessToken';
const REFRESH_TOKEN_KEY = 'auth.refreshToken';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly statusCode?: number,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

function extractErrorData(payload: unknown) {
  const errorPayload =
    typeof payload === 'object' && payload !== null && 'error' in payload
      ? (payload as { error?: unknown }).error
      : payload;

  if (typeof errorPayload === 'string') {
    return { message: errorPayload, fieldErrors: undefined as Record<string, string[]> | undefined };
  }

  if (typeof errorPayload === 'object' && errorPayload !== null) {
    const messageValue = (errorPayload as { message?: unknown }).message;
    const fieldErrorsValue = (errorPayload as { fieldErrors?: unknown }).fieldErrors;
    const fieldErrors = Array.isArray(fieldErrorsValue)
      ? Object.fromEntries(
          fieldErrorsValue
            .filter(
              (item): item is { field: string; messages: string[] } =>
                typeof item === 'object' &&
                item !== null &&
                typeof (item as { field?: unknown }).field === 'string' &&
                Array.isArray((item as { messages?: unknown }).messages),
            )
            .map((item) => [item.field, item.messages]),
        )
      : undefined;

    if (Array.isArray(messageValue)) {
      return {
        message: messageValue.join(' '),
        fieldErrors,
      };
    }

    if (typeof messageValue === 'string') {
      return {
        message: messageValue,
        fieldErrors,
      };
    }
  }

  return {
    message: 'Não foi possível concluir a ação agora. Tente novamente em instantes.',
    fieldErrors: undefined as Record<string, string[]> | undefined,
  };
}

function getStorage() {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.sessionStorage;
}

function getAccessToken() {
  return getStorage()?.getItem(ACCESS_TOKEN_KEY) ?? null;
}

function getRefreshToken() {
  return getStorage()?.getItem(REFRESH_TOKEN_KEY) ?? null;
}

export function persistAuthSession(session: {
  accessToken: string;
  refreshToken: string;
}) {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  storage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
}

export function clearAuthSession() {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.removeItem(ACCESS_TOKEN_KEY);
  storage.removeItem(REFRESH_TOKEN_KEY);
}

export function getCachedAuthState() {
  const storage = getStorage();
  if (!storage) {
    return null;
  }

  return {
    accessToken: storage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: storage.getItem(REFRESH_TOKEN_KEY),
  };
}

let refreshPromise: Promise<void> | null = null;

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearAuthSession();
    throw new Error('Sessao expirada');
  }

  refreshPromise = fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (response) => {
      if (!response.ok) {
        clearAuthSession();
        throw new Error('Sessao expirada');
      }

      const session = (await response.json()) as {
        accessToken: string;
        refreshToken: string;
      };

      persistAuthSession(session);
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

async function request<T>(path: string, init?: RequestInit, retryOnAuthError = true) {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAccessToken() ? `Bearer ${getAccessToken()}` : '',
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401 && retryOnAuthError && !path.startsWith('/auth/')) {
    await refreshAccessToken();
    return request<T>(path, init, false);
  }

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const error = extractErrorData(payload);

    throw new ApiRequestError(error.message, response.status, error.fieldErrors);
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  delete: <T>(path: string) =>
    request<T>(path, {
      method: 'DELETE',
    }),
};
