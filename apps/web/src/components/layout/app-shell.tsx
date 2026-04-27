'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@acme/ui';
import { initials } from '@acme/utils';
import { navigationItems } from '@/config/navigation';
import { useAuth } from '@/providers/auth-provider';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { permissions, user, logout } = useAuth();

  return (
    <div className="min-h-screen px-3 py-3 sm:px-4">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-7xl gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="flex flex-col gap-6 rounded-[2rem] border border-white/10 bg-[#14213d] p-5 text-white shadow-[0_24px_60px_rgba(20,33,61,0.22)]">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.3em] text-white/60">Gestao Hub</p>
            <h1 className="text-2xl font-extrabold">Painel operacional</h1>
          </div>

          <nav className="grid gap-2">
            {navigationItems
              .filter((item) => !item.hidden)
              .filter((item) => !item.permission || permissions.includes(item.permission))
              .map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                      active
                        ? 'bg-white text-ink shadow-sm'
                        : 'bg-white/10 text-white hover:bg-white/15'
                    }`}
                    href={item.href}
                    prefetch={false}
                  >
                    {item.label}
                  </Link>
                );
              })}
          </nav>

          <div className="mt-auto space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/60">Sessao</p>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-sm font-bold">
                  {initials(user?.name ?? 'GH')}
                </div>
                <div>
                  <p className="font-semibold">{user?.name}</p>
                  <p className="text-sm text-white/70">{user?.email}</p>
                </div>
              </div>
            </div>
            <Button
              className="w-full text-white hover:bg-white/10 hover:text-white"
              variant="ghost"
              onClick={() => void logout()}
            >
              Sair
            </Button>
          </div>
        </aside>

        <main className="rounded-[2rem] border border-white/60 bg-white/70 p-4 shadow-soft backdrop-blur sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
