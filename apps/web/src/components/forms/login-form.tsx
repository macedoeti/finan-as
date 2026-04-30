'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Input } from '@acme/ui';
import { useAuth } from '@/providers/auth-provider';

const schema = z.object({
  email: z.string().email('Digite um e-mail válido para entrar.'),
  password: z.string().min(8, 'Sua senha precisa ter pelo menos 8 caracteres.'),
});

type LoginFormValues = z.infer<typeof schema>;

export function LoginForm() {
  const { login, isLoading, error } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = handleSubmit(async (values) => {
    const session = await login(values);
    window.location.assign(
      session.user.requiresPasswordChange ? '/app/ajustar-senha' : '/app/dashboard',
    );
  });

  return (
    <Card className="w-full max-w-xl rounded-[1.8rem] border border-slate-200/80 bg-white/92 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-8">
      <div className="space-y-3">
        <span className="inline-flex w-fit rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-brand-700">
          Acesso seguro
        </span>
        <div className="space-y-2">
          <h2 className="text-3xl font-black tracking-tight text-ink sm:text-[2.15rem]">
            Bem-vindo de volta ao nucon
          </h2>
          <p className="max-w-md text-sm leading-6 text-slate-500">
            Entre para acompanhar sua vida financeira com clareza, leveza e uma experiência que realmente cuida de cada detalhe.
          </p>
        </div>
      </div>

      <form
        className="mt-8 space-y-4"
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <Input
          label="E-mail"
          type="email"
          placeholder="voce@exemplo.com"
          autoComplete="username"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Senha"
          type="password"
          placeholder="Digite sua senha"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <Button className="w-full rounded-2xl py-3 text-base" disabled={isLoading} type="submit">
          {isLoading ? 'Entrando no seu espaço...' : 'Entrar no nucon'}
        </Button>

        <div className="rounded-[1.4rem] border border-slate-200 bg-slate-50/80 px-4 py-4 text-center">
          <p className="text-sm text-slate-600">
            Ainda não tem acesso? Peça sua entrada e entre na fila de aprovação.
          </p>
          <Link
            className="mt-3 inline-flex text-sm font-semibold text-brand-700 transition hover:text-brand-800"
            href="/primeiro-acesso"
            prefetch={false}
          >
            Meu primeiro acesso
          </Link>
        </div>
      </form>
    </Card>
  );
}
