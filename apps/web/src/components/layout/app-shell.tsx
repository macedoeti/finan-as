'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@acme/ui';
import { initials } from '@acme/utils';
import { navigationItems } from '@/config/navigation';
import { useAuth } from '@/providers/auth-provider';
import { usePrivacy } from '@/providers/privacy-provider';

function VisibilityIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6S2 12 2 12Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ) : (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M3 3l18 18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M10.7 5.2A11.6 11.6 0 0 1 12 5c6.2 0 10 7 10 7a17.4 17.4 0 0 1-4.1 4.7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M6.4 6.4C3.9 8.1 2 12 2 12s3.8 7 10 7c1.6 0 3-.3 4.2-.8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M9.9 9.9A3 3 0 0 0 14 14"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

const navigationGroups: Array<{
  key: 'overview' | 'routine' | 'life' | 'management';
  label: string;
  description: string;
  accent: string;
  icon: string;
}> = [
  {
    key: 'overview',
    label: 'Visão rápida',
    description: 'O que merece sua atenção agora',
    accent: 'from-sky-400/35 to-cyan-300/10',
    icon: '◉',
  },
  {
    key: 'routine',
    label: 'Dia a dia',
    description: 'Onde você registra e organiza a rotina financeira',
    accent: 'from-emerald-400/35 to-lime-300/10',
    icon: '⟳',
  },
  {
    key: 'life',
    label: 'Vida financeira',
    description: 'Patrimônio, família e evolução do seu momento de vida',
    accent: 'from-amber-300/35 to-rose-300/10',
    icon: '◆',
  },
  {
    key: 'management',
    label: 'Administração',
    description: 'Acessos, segurança e operação do sistema',
    accent: 'from-fuchsia-300/30 to-white/5',
    icon: '⌘',
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { permissions, user, logout } = useAuth();
  const { valuesVisible, toggleValuesVisible } = usePrivacy();
  const requiresPasswordChange = Boolean(user?.requiresPasswordChange);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    overview: true,
    routine: true,
    life: true,
    management: true,
  });
  const visibleItems = navigationItems
    .filter((item) => !item.hidden)
    .filter((item) => !item.permission || permissions.includes(item.permission));
  const activeGroup = useMemo(
    () => visibleItems.find((item) => item.href === pathname)?.group,
    [pathname, visibleItems],
  );

  const navigationContent = requiresPasswordChange ? (
    <div className="rounded-[1.75rem] border border-amber-300/20 bg-amber-300/10 p-4 text-sm leading-7 text-white/80">
      Antes de continuar, escolha sua nova senha definitiva. Esse passo protege seu acesso e deixa sua entrada no nucon mais segura.
    </div>
  ) : (
    <nav className="space-y-4">
      {navigationGroups.map((group) => {
        const items = visibleItems.filter((item) => item.group === group.key);
        if (!items.length) {
          return null;
        }

        const isCollapsed = Boolean(collapsedGroups[group.key]);

        return (
          <section
            key={group.key}
            className={`overflow-hidden rounded-[1.5rem] border p-3 ${
              activeGroup === group.key
                ? 'border-white/18 bg-white/8 shadow-[0_14px_34px_rgba(15,23,42,0.18)]'
                : 'border-white/10 bg-white/5'
            }`}
          >
            <button
              className={`relative mb-3 flex w-full items-start gap-3 rounded-[1.15rem] bg-gradient-to-r px-3 py-3 text-left transition-all duration-300 ${group.accent} ${sidebarCompact ? 'justify-center px-2' : ''}`}
              onClick={() => {
                setCollapsedGroups((current) => ({
                  ...current,
                  [group.key]: !current[group.key],
                }));
              }}
              title={group.label}
              type="button"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/12 text-base text-white/90">
                {group.icon}
              </span>
              {!sidebarCompact ? (
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.24em] text-white/55">
                    {group.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-white/70">
                    {group.description}
                  </span>
                </span>
              ) : null}
              {!sidebarCompact ? (
                <span className="pt-1 text-sm text-white/65">
                  {isCollapsed ? '+' : '–'}
                </span>
              ) : null}
            </button>

            <div
              className={`grid gap-2 overflow-hidden transition-all duration-300 ${
                isCollapsed ? 'max-h-0 opacity-0' : 'max-h-[32rem] opacity-100'
              }`}
            >
              {items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    className={`group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-300 ${
                      active
                        ? 'bg-white text-ink shadow-[0_10px_24px_rgba(255,255,255,0.18)]'
                        : 'bg-white/10 text-white hover:bg-white/15'
                    } ${sidebarCompact ? 'justify-center px-2' : ''}`}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    prefetch={false}
                    title={item.label}
                  >
                    <span
                      className={`relative flex h-8 w-8 items-center justify-center rounded-xl text-xs transition-all duration-300 ${
                        active
                          ? 'bg-slate-100 text-ink ring-2 ring-brand-300/70'
                          : 'bg-white/8 text-white/75 group-hover:bg-white/12'
                      }`}
                    >
                      {item.icon}
                    </span>
                    {sidebarCompact && active ? (
                      <span className="absolute inset-y-2 left-0 w-1 rounded-full bg-brand-400" />
                    ) : null}
                    {!sidebarCompact ? <span className="flex-1">{item.label}</span> : null}
                    {sidebarCompact ? (
                      <span className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-20 -translate-y-1/2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-ink opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">
                        {item.label}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen px-3 py-3 sm:px-4">
      <div className="mx-auto mb-4 flex items-center justify-between rounded-[1.6rem] border border-white/50 bg-white/75 px-4 py-3 shadow-soft backdrop-blur lg:hidden">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-400">
            nucon
          </p>
          <p className="text-lg font-black tracking-tight text-ink">nucon</p>
          <p className="text-xs leading-5 text-slate-500">No controle sem controle!</p>
        </div>
        <button
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-lg font-bold text-ink shadow-sm transition hover:bg-slate-50"
          onClick={() => setMobileMenuOpen((current) => !current)}
          type="button"
        >
          {mobileMenuOpen ? '×' : '≡'}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden">
          <div className="h-full w-[88vw] max-w-sm overflow-y-auto rounded-r-[2rem] border-r border-white/10 bg-[#14213d] p-5 text-white shadow-[0_24px_60px_rgba(20,33,61,0.28)]">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
                  nucon
                </p>
                <h1 className="text-3xl font-black tracking-tight text-white">nucon</h1>
                <p className="max-w-[16rem] text-sm leading-6 text-white/72">
                  No controle sem controle!
                </p>
              </div>
              <button
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-lg"
                onClick={() => setMobileMenuOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>

            {navigationContent}

            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/60">Sessão</p>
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
          </div>
        </div>
      ) : null}

      <div
        className={`mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-7xl gap-4 transition-all duration-300 ${
          sidebarCompact ? 'lg:grid-cols-[112px_1fr]' : 'lg:grid-cols-[280px_1fr]'
        }`}
      >
        <aside className="hidden flex-col gap-6 rounded-[2rem] border border-white/10 bg-[#14213d] p-5 text-white shadow-[0_24px_60px_rgba(20,33,61,0.22)] transition-all duration-300 lg:flex">
          <div className={`flex items-start ${sidebarCompact ? 'justify-center' : 'justify-between'} gap-3`}>
            <div className={`space-y-1 ${sidebarCompact ? 'text-center' : ''}`}>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">nucon</p>
              <h1
                className={`font-black tracking-tight text-white ${sidebarCompact ? 'text-2xl leading-none' : 'text-[2rem] leading-none'}`}
              >
                {sidebarCompact ? 'nu' : 'nucon'}
              </h1>
              {!sidebarCompact ? (
                <p className="max-w-[11rem] text-sm leading-5 text-white/70">
                  No controle sem controle!
                </p>
              ) : null}
            </div>
            <button
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-lg text-white/85 transition-all duration-300 hover:bg-white/15"
              onClick={() => setSidebarCompact((current) => !current)}
              title={sidebarCompact ? 'Expandir menu' : 'Recolher menu'}
              type="button"
            >
              {sidebarCompact ? '→' : '←'}
            </button>
          </div>

          {navigationContent}

          <div className="mt-auto space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
              {!sidebarCompact ? (
                <p className="text-xs uppercase tracking-[0.2em] text-white/60">Sessão</p>
              ) : null}
              <div className={`mt-3 flex items-center gap-3 ${sidebarCompact ? 'justify-center' : ''}`}>
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-sm font-bold">
                  {initials(user?.name ?? 'GH')}
                </div>
                {!sidebarCompact ? (
                  <div>
                    <p className="font-semibold">{user?.name}</p>
                    <p className="text-sm text-white/70">{user?.email}</p>
                  </div>
                ) : null}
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

        <main
          className={`rounded-[2rem] border border-white/60 bg-white/70 p-4 shadow-soft backdrop-blur transition-all duration-300 sm:p-6 ${
            sidebarCompact ? 'lg:pl-5' : 'lg:pl-6'
          }`}
        >
          <div className="mb-5 flex items-center justify-end">
            <button
              className="group inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-sm font-semibold text-slate-600 shadow-[0_12px_30px_rgba(15,23,42,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand-700"
              onClick={toggleValuesVisible}
              title={valuesVisible ? 'Ocultar valores financeiros' : 'Mostrar valores financeiros'}
              type="button"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-2xl border transition-all duration-300 ${
                  valuesVisible
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                <VisibilityIcon visible={valuesVisible} />
              </span>
              <span className="text-left">
                <span className="block text-[11px] uppercase tracking-[0.22em] text-slate-400">
                  Privacidade
                </span>
                <span className="block text-sm font-semibold text-ink">
                  {valuesVisible ? 'Valores visíveis' : 'Valores protegidos'}
                </span>
              </span>
            </button>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
