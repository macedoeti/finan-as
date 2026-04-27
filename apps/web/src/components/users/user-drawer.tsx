'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { UserSummary } from '@acme/types';
import { useRoles } from '@/hooks/use-roles';
import { apiClient } from '@/lib/api-client';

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
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  roleIds: string[];
}

export function UserDrawer({ isOpen, onClose, onSuccess, user }: UserDrawerProps) {
  const { data: roles } = useRoles();
  const { register, handleSubmit, reset, setValue, watch } = useForm<UserFormValues>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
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
      status: user?.status ?? 'ACTIVE',
      roleIds: user?.roles.map((role) => role.id) ?? [],
    });
  }, [reset, user]);

  const roleIds = watch('roleIds');

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      ...values,
      roleIds,
      ...(values.password ? { password: values.password } : {}),
    };

    if (user) {
      await apiClient.patch(`/users/${user.id}`, payload);
    } else {
      await apiClient.post('/users', payload);
    }

    onSuccess();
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
              {user ? 'Editar usuario' : 'Novo usuario'}
            </h2>
            <p className="text-sm text-slate-500">Cadastre dados e perfis de acesso.</p>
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
          <Input label="Nome" {...register('name')} />
          <Input label="E-mail" type="email" {...register('email')} />
          <Input
            label={user ? 'Nova senha (opcional)' : 'Senha'}
            type="password"
            {...register('password')}
          />
          <Input label="Telefone" {...register('phone')} />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Status
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('status')}>
              <option value="ACTIVE">ATIVO</option>
              <option value="INACTIVE">INATIVO</option>
              <option value="PENDING">PENDENTE</option>
            </select>
          </label>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Perfis</p>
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
          </div>

          <Button className="w-full" type="submit">
            Salvar
          </Button>
        </form>
      </div>
    </div>
  );
}
