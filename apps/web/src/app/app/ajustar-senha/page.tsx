'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Button, Card, Input } from '@acme/ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useAuth } from '@/providers/auth-provider';
import { useFeedback } from '@/providers/feedback-provider';

interface ChangePasswordValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ChangeInitialPasswordPage() {
  const router = useRouter();
  const { changePassword, isLoading, user } = useAuth();
  const { showToast } = useFeedback();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPassword = watch('newPassword');

  const onSubmit = handleSubmit(async (values) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      showToast({
        tone: 'success',
        title: 'Senha atualizada com sucesso',
        description: 'Seu acesso ficou protegido e você já pode seguir para o painel principal.',
      });
      router.push('/app/dashboard');
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Ainda não foi possível concluir',
        description: getUserFacingErrorMessage(
          error,
          'Revise os dados informados e tente novamente.',
        ),
      });
    }
  });

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-4xl items-center justify-center">
      <div className="grid w-full gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="rounded-[2rem] border-0 bg-gradient-to-br from-ink via-[#18325d] to-brand-700 p-7 text-white shadow-[0_28px_90px_rgba(15,23,42,0.22)]">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70">
            Primeiro acesso
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight">
            Seu acesso já foi liberado. Agora falta deixar a entrada com a sua cara.
          </h1>
          <p className="mt-4 text-sm leading-7 text-white/75">
            {user?.name
              ? `${user.name}, escolha sua nova senha definitiva para continuar no nucon com mais segurança e tranquilidade.`
              : 'Escolha sua nova senha definitiva para continuar no nucon com mais segurança e tranquilidade.'}
          </p>

          <div className="mt-8 grid gap-4 text-sm">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
              A senha provisória enviada por e-mail vale só para este primeiro momento.
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
              Assim que você concluir esta etapa, o restante da plataforma será liberado normalmente.
            </div>
          </div>
        </Card>

        <Card className="rounded-[2rem] bg-white/90 p-7 shadow-soft">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
              Segurança inicial
            </p>
            <h2 className="text-3xl font-extrabold text-ink">Defina sua nova senha</h2>
            <p className="text-sm leading-6 text-slate-500">
              É rápido e garante que só você siga com este acesso.
            </p>
          </div>

          <form
            className="mt-8 space-y-4"
            onSubmit={(event) => {
              void onSubmit(event);
            }}
          >
            <Input
              label="Senha provisória recebida por e-mail"
              type="password"
              autoComplete="current-password"
              error={errors.currentPassword?.message}
              {...register('currentPassword', {
                required: 'Informe a senha provisória que chegou por e-mail.',
                minLength: {
                  value: 8,
                  message: 'A senha provisória precisa ter pelo menos 8 caracteres.',
                },
              })}
            />

            <Input
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              error={errors.newPassword?.message}
              {...register('newPassword', {
                required: 'Crie sua nova senha para continuar.',
                minLength: {
                  value: 8,
                  message: 'Sua nova senha precisa ter pelo menos 8 caracteres.',
                },
              })}
            />

            <Input
              label="Confirmar nova senha"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword', {
                required: 'Confirme sua nova senha para seguir.',
                validate: (value) =>
                  value === newPassword || 'A confirmação precisa ser igual à nova senha.',
              })}
            />

            <Button className="w-full" disabled={isLoading} type="submit">
              {isLoading ? 'Salvando sua nova senha...' : 'Concluir meu primeiro acesso'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
