'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Input } from '@acme/ui';
import { useAuth } from '@/providers/auth-provider';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type LoginFormValues = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const { login, isLoading, error } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: 'admin@example.com',
      password: 'Admin@12345',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    await login(values);
    router.push('/app/dashboard');
  });

  return (
    <Card className="w-full max-w-md bg-transparent p-0 shadow-none">
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
          Acesso seguro
        </p>
        <h2 className="text-3xl font-extrabold text-ink">Entrar na plataforma</h2>
        <p className="text-sm text-slate-500">
          Use seu usuario para acessar dashboard, usuarios, perfis e auditoria.
        </p>
      </div>

      <form
        className="mt-8 space-y-4"
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <Input label="E-mail" type="email" error={errors.email?.message} {...register('email')} />
        <Input
          label="Senha"
          type="password"
          error={errors.password?.message}
          {...register('password')}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button className="w-full" disabled={isLoading} type="submit">
          {isLoading ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>
    </Card>
  );
}
