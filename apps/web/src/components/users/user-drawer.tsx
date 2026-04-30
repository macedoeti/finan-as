'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { UserSummary } from '@acme/types';
import { useRoles } from '@/hooks/use-roles';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import { formatPhone, INCOME_RANGE_LABELS, USER_STATUS_LABELS } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface UserDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: UserSummary | null;
}

interface UserFormValues {
  name: string;
  email: string;
  password: string;
  phone?: string;
  birthDate?: string;
  incomeRange?: UserSummary['incomeRange'];
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  roleIds: string[];
}

export function UserDrawer({ isOpen, onClose, onSuccess, user }: UserDrawerProps) {
  const { data: roles } = useRoles();
  const { showToast } = useFeedback();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UserFormValues>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      birthDate: '',
      incomeRange: undefined,
      status: 'ACTIVE',
      roleIds: [],
    },
  });

  useEffect(() => {
    reset({
      name: user?.name ?? '',
      email: user?.email ?? '',
      password: '',
      phone: user?.phone ?? '',
      birthDate: user?.birthDate?.slice(0, 10) ?? '',
      incomeRange: user?.incomeRange ?? undefined,
      status: user?.status ?? 'ACTIVE',
      roleIds: user?.roles.map((role) => role.id) ?? [],
    });
  }, [reset, user]);

  const roleIds = watch('roleIds');
  const phoneRegistration = register('phone');

  const onSubmit = handleSubmit(async (values) => {
    if (!roleIds.length) {
      showToast({
        tone: 'info',
        title: 'Escolha um perfil de acesso',
        description: 'Defina pelo menos um perfil antes de salvar este cadastro.',
      });
      return;
    }

    try {
      const { password, ...restValues } = values;
      const payload = {
        ...restValues,
        phone: values.phone?.trim() ? values.phone : undefined,
        birthDate: values.birthDate?.trim() ? values.birthDate : undefined,
        incomeRange: values.incomeRange || undefined,
        roleIds,
        ...(password?.trim() ? { password: password.trim() } : {}),
      };

      if (user) {
        await apiClient.patch(`/users/${user.id}`, payload);
      } else {
        await apiClient.post('/users', payload);
      }

      showToast({
        tone: 'success',
        title: user ? 'Cadastro atualizado' : 'Pessoa adicionada com sucesso',
        description: user
          ? 'As informações foram atualizadas com sucesso.'
          : 'O novo acesso já está pronto para uso.',
      });
      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      showToast({
        tone: 'error',
        title: 'Não foi possível salvar agora',
        description: getUserFacingErrorMessage(
          error,
          'Revise os dados informados e tente novamente.',
        ),
      });
    }
  });

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-sm">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">
              {user ? 'Ajustar pessoa' : 'Novo acesso'}
            </h2>
            <p className="text-sm text-slate-500">
              {user
                ? 'Atualize dados, situação e níveis de acesso.'
                : 'Cadastre dados básicos e defina o perfil de acesso.'}
            </p>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            void onSubmit(event);
          }}
        >
          <Input
            label="Nome completo"
            error={errors.name?.message}
            {...register('name', {
              required: 'Informe o nome da pessoa.',
              validate: (value) =>
                value.trim().length >= 3 || 'Digite um nome com pelo menos 3 letras.',
            })}
          />
          <Input
            label="E-mail de acesso"
            type="email"
            error={errors.email?.message}
            {...register('email', {
              required: 'Informe o e-mail de acesso.',
              pattern: {
                value: /\S+@\S+\.\S+/,
                message: 'Digite um e-mail válido para continuar.',
              },
            })}
          />
          <Input
            label={user ? 'Nova senha (opcional)' : 'Senha inicial'}
            type="password"
            error={errors.password?.message}
            {...register('password', {
              validate: (value) =>
                !value || value.length >= 8 || 'A senha precisa ter pelo menos 8 caracteres.',
            })}
          />
          <Input
            label="Telefone"
            placeholder="(11) 99999-9999"
            error={errors.phone?.message}
            value={watch('phone') ?? ''}
            onChange={(event) => setValue('phone', formatPhone(event.target.value))}
          />
          <input type="hidden" {...phoneRegistration} />
          <Input label="Data de nascimento" type="date" {...register('birthDate')} />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Faixa de renda
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('incomeRange')}>
              <option value="">Prefiro não informar agora</option>
              {Object.entries(INCOME_RANGE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação do acesso
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('status')}>
              <option value="ACTIVE">{USER_STATUS_LABELS.ACTIVE}</option>
              <option value="INACTIVE">{USER_STATUS_LABELS.INACTIVE}</option>
              <option value="PENDING">{USER_STATUS_LABELS.PENDING}</option>
            </select>
          </label>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Perfis de acesso</p>
            <div className="grid gap-2">
              {roles?.map((role: { id: string; name: string; description: string }) => {
                const checked = roleIds.includes(role.id);

                return (
                  <label
                    key={role.id}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3"
                  >
                    <input
                      checked={checked}
                      type="checkbox"
                      onChange={(event) => {
                        const nextRoles = event.target.checked
                          ? [...roleIds, role.id]
                          : roleIds.filter((item) => item !== role.id);

                        setValue('roleIds', nextRoles);
                      }}
                    />
                    <div>
                      <p className="font-semibold text-ink">{role.name}</p>
                      <p className="text-sm text-slate-500">{role.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>
            {!roleIds.length ? (
              <p className="text-xs text-red-600">
                Escolha pelo menos um perfil para liberar o acesso.
              </p>
            ) : null}
          </div>

          <Button className="w-full" type="submit">
            {user ? 'Salvar ajustes' : 'Criar acesso'}
          </Button>
        </form>
      </div>
    </div>
  );
}
