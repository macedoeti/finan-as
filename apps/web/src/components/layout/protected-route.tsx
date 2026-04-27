'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/providers/auth-provider';
import { navigationItems } from '@/config/navigation';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, bootstrapComplete, permissions } = useAuth();

  useEffect(() => {
    if (bootstrapComplete && !isAuthenticated) {
      router.replace('/login');
      return;
    }

    const matchedRoute = navigationItems.find((item) => pathname.startsWith(item.href));
    if (
      bootstrapComplete &&
      isAuthenticated &&
      matchedRoute?.permission &&
      !permissions.includes(matchedRoute.permission)
    ) {
      router.replace('/app/unauthorized');
    }
  }, [bootstrapComplete, isAuthenticated, pathname, permissions, router]);

  if (!bootstrapComplete) {
    return <div className="flex min-h-screen items-center justify-center">Carregando...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  const matchedRoute = navigationItems.find((item) => pathname.startsWith(item.href));
  if (matchedRoute?.permission && !permissions.includes(matchedRoute.permission)) {
    return null;
  }

  return <>{children}</>;
}
