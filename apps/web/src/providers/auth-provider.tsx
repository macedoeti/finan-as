'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { AuthSession, PermissionCode, UserSummary } from '@acme/types';
import {
  apiClient,
  clearAuthSession,
  getCachedAuthState,
  persistAuthSession,
} from '@/lib/api-client';

interface LoginPayload {
  email: string;
  password: string;
}

interface AuthContextValue {
  user: UserSummary | null;
  permissions: PermissionCode[];
  isAuthenticated: boolean;
  bootstrapComplete: boolean;
  isLoading: boolean;
  error: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [permissions, setPermissions] = useState<PermissionCode[]>([]);
  const [bootstrapComplete, setBootstrapComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const bootstrapSession = async () => {
      const cached = getCachedAuthState();
      if (!cached?.accessToken && !cached?.refreshToken) {
        setBootstrapComplete(true);
        return;
      }

      try {
        const response = await apiClient.get<{
          user: UserSummary;
          permissions: PermissionCode[];
        }>('/auth/me');
        setUser(response.user);
        setPermissions(response.permissions);
        const latestSession = getCachedAuthState();
        if (latestSession?.accessToken && latestSession.refreshToken) {
          persistAuthSession({
            accessToken: latestSession.accessToken,
            refreshToken: latestSession.refreshToken,
          });
        }
      } catch {
        clearAuthSession();
        setUser(null);
        setPermissions([]);
      } finally {
        setBootstrapComplete(true);
      }
    };

    void bootstrapSession();
  }, []);

  const login = async (payload: LoginPayload) => {
    setIsLoading(true);
    setError(null);

    try {
      const session = await apiClient.post<AuthSession>('/auth/login', payload);
      persistAuthSession(session);
      setUser(session.user);
      setPermissions(session.permissions);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Falha ao autenticar');
      throw caughtError;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    const refreshToken = getCachedAuthState()?.refreshToken;

    if (refreshToken) {
      await apiClient.post('/auth/logout', { refreshToken }).catch(() => null);
    }

    clearAuthSession();
    setUser(null);
    setPermissions([]);
  };

  const value: AuthContextValue = {
    user,
    permissions,
    isAuthenticated: Boolean(user),
    bootstrapComplete,
    isLoading,
    error,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
