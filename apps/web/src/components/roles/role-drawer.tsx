'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { PermissionSummary, RoleSummary } from '@acme/types';
import { getPermissionLabel } from '@acme/utils';
import { usePermissions } from '@/hooks/use-permissions';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { getPermissionAreaLabel } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface RoleDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  role: RoleSummary | null;
}

interface RoleFormValues {
  name: string;
  description: string;
  permissionIds: string[];
}

export function RoleDrawer({ isOpen, onClose, onSuccess, role }: RoleDrawerProps) {
  const { data: permissions } = usePermissions();
  const { showToast } = useFeedback();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RoleFormValues>({
    defaultValues: {
      name: '',
      description: '',
      permissionIds: [],
    },
  });

  const selectedPermissionIds = watch('permissionIds');

  useEffect(() => {
    reset({
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissionIds:
        permissions
          ?.filter((permission) => role?.permissions.includes(permission.code))
          .map((permission) => permission.id) ?? [],
    });
  }, [permissions, reset, role]);

  const groupedPermissions = (permissions ?? []).reduce<Record<string, PermissionSummary[]>>(
    (accumulator, permission) => {
      const area = getPermissionAreaLabel(permission.code);
      if (!accumulator[area]) {
        accumulator[area] = [];
      }
      accumulator[area].push(permission);
      return accumulator;
    },
    {},
  );

  const onSubmit = handleSubmit(async (values) => {
    if (!selectedPermissionIds.length) {
      showToast({
        tone: 'info',
        title: 'Escolha pelo menos um acesso',
        description: 'Selecione o que esse perfil poderá visualizar ou fazer no sistema.',
      });
      return;
    }

    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        permissionIds: selectedPermissionIds,
      };

      if (role) {
        await apiClient.patch(`/roles/${role.id}`, payload);
      } else {
        await apiClient.post('/roles', payload);
      }

      showToast({
        tone: 'success',
        title: role ? 'Perfil atualizado' : 'Perfil criado com sucesso',
        description: role
          ? 'As regras deste perfil já foram atualizadas.'
          : 'O novo perfil já pode ser usado nos acessos.',
      });
      onSuccess();
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Não foi possível salvar o perfil',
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
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">
              {role ? 'Ajustar perfil' : 'Novo perfil'}
            </h2>
            <p className="text-sm text-slate-500">
              {role
                ? 'Atualize o nome, a proposta do perfil e os acessos que fazem sentido para ele.'
                : 'Monte um novo perfil de acesso com o nível certo de autonomia.'}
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
            label="Nome do perfil"
            error={errors.name?.message}
            {...register('name', {
              required: 'Dê um nome para este perfil.',
              validate: (value) =>
                value.trim().length >= 3 || 'Use um nome com pelo menos 3 letras.',
            })}
            disabled={Boolean(role?.isCore)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Como esse perfil será usado
            <textarea
              className="min-h-28 rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              placeholder="Exemplo: acompanha relatórios, vê o patrimônio da família e registra despesas do dia a dia."
              {...register('description', {
                required: 'Explique de forma simples a função deste perfil.',
                validate: (value) =>
                  value.trim().length >= 8 || 'Descreva esse perfil com um pouco mais de clareza.',
              })}
            />
            {errors.description?.message ? (
              <span className="text-xs text-red-600">{errors.description.message}</span>
            ) : null}
          </label>

          {role?.isCore ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Esse é um perfil principal do nucon. Você pode ajustar a descrição, mas o nome permanece protegido para manter a base estável.
            </div>
          ) : null}

          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-slate-700">Acessos liberados</p>
              <p className="text-xs leading-5 text-slate-500">
                Marque o que esse perfil poderá ver ou fazer. Pense na rotina real da pessoa que vai usar esse acesso.
              </p>
            </div>

            <div className="space-y-4">
              {Object.entries(groupedPermissions).map(([area, areaPermissions]) => (
                <div key={area} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-sm font-semibold text-ink">{area}</p>
                  <div className="mt-3 grid gap-2">
                    {areaPermissions.map((permission) => {
                      const checked = selectedPermissionIds.includes(permission.id);

                      return (
                        <label
                          key={permission.id}
                          className="flex items-start gap-3 rounded-2xl border border-white bg-white px-3 py-3"
                        >
                          <input
                            checked={checked}
                            type="checkbox"
                            onChange={(event) => {
                              const nextPermissions = event.target.checked
                                ? [...selectedPermissionIds, permission.id]
                                : selectedPermissionIds.filter((item) => item !== permission.id);

                              setValue('permissionIds', nextPermissions);
                            }}
                          />
                          <div className="space-y-1">
                            <p className="font-semibold text-ink">
                              {getPermissionLabel(permission.code)}
                            </p>
                            <p className="text-sm text-slate-500">{permission.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {!selectedPermissionIds.length ? (
              <p className="text-xs text-red-600">
                Escolha pelo menos um acesso para salvar este perfil.
              </p>
            ) : null}
          </div>

          <Button className="w-full" type="submit">
            {role ? 'Salvar perfil' : 'Criar perfil'}
          </Button>
        </form>
      </div>
    </div>
  );
}
