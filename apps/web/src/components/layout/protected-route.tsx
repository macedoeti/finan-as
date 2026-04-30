'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/providers/auth-provider';
import { navigationItems } from '@/config/navigation';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated, bootstrapComplete, permissions, user } = useAuth();

  useEffect(() => {
    if (bootstrapComplete && !isAuthenticated) {
      window.location.replace('/login');
      return;
    }

    const matchedRoute = navigationItems.find((item) => pathname.startsWith(item.href));
    if (
      bootstrapComplete &&
      isAuthenticated &&
      user?.requiresPasswordChange &&
      pathname !== '/app/ajustar-senha'
    ) {
      window.location.replace('/app/ajustar-senha');
      return;
    }

    if (
      bootstrapComplete &&
      isAuthenticated &&
      !user?.requiresPasswordChange &&
      pathname === '/app/ajustar-senha'
    ) {
      window.location.replace('/app/dashboard');
      return;
    }

    if (
      bootstrapComplete &&
      isAuthenticated &&
      matchedRoute?.permission &&
      !permissions.includes(matchedRoute.permission)
    ) {
      window.location.replace('/app/unauthorized');
    }
  }, [bootstrapComplete, isAuthenticated, pathname, permissions, user?.requiresPasswordChange]);

  if (!bootstrapComplete) {
    return <div className="flex min-h-screen items-center justify-center">Carregando...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  if (user?.requiresPasswordChange && pathname !== '/app/ajustar-senha') {
    return null;
  }

  const matchedRoute = navigationItems.find((item) => pathname.startsWith(item.href));
  if (matchedRoute?.permission && !permissions.includes(matchedRoute.permission)) {
    return null;
  }

  return <>{children}</>;
}
