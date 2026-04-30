'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import { PERMISSIONS } from '@acme/utils';
import type { PermissionSummary } from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

interface PermissionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  permission: PermissionSummary | null;
}

interface PermissionFormValues {
  code: string;
  description: string;
}

export function PermissionDrawer({
  isOpen,
  onClose,
  onSuccess,
  permission,
}: PermissionDrawerProps) {
  const { showToast } = useFeedback();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PermissionFormValues>({
    defaultValues: {
      code: '',
      description: '',
    },
  });

  const isCorePermission = Boolean(permission?.isCore);

  useEffect(() => {
    reset({
      code: permission?.code ?? '',
      description: permission?.description ?? '',
    });
  }, [permission, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const payload = {
        code: values.code.trim().toLowerCase(),
        description: values.description.trim(),
      };

      if (permission) {
        await apiClient.patch(`/permissions/${permission.id}`, payload);
      } else {
        await apiClient.post('/permissions', payload);
      }

      showToast({
        tone: 'success',
        title: permission ? 'Permissão atualizada' : 'Permissão criada com sucesso',
        description: permission
          ? 'A regra de acesso já foi ajustada.'
          : 'A nova regra de acesso já está disponível para os perfis.',
      });
      onSuccess();
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Não foi possível salvar a permissão',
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
              {permission ? 'Ajustar permissão' : 'Nova permissão'}
            </h2>
            <p className="text-sm text-slate-500">
              {permission
                ? 'Refine como essa regra aparece e funciona dentro do nucon.'
                : 'Crie uma nova regra de acesso para dar mais flexibilidade aos perfis.'}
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
            label="Código interno"
            placeholder="Exemplo: relatorio:exportar"
            error={errors.code?.message}
            {...register('code', {
              required: 'Informe o código interno da permissão.',
              pattern: {
                value: /^[a-z0-9-]+:[a-z0-9-]+$/i,
                message: 'Use o formato area:acao, como relatorio:exportar.',
              },
            })}
            disabled={isCorePermission}
          />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Como essa permissão deve aparecer
            <textarea
              className="min-h-28 rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              placeholder="Exemplo: Exportar relatórios em PDF e planilha."
              {...register('description', {
                required: 'Explique o que essa permissão libera na prática.',
                validate: (value) =>
                  value.trim().length >= 8 || 'Descreva essa regra com mais clareza.',
              })}
            />
            {errors.description?.message ? (
              <span className="text-xs text-red-600">{errors.description.message}</span>
            ) : null}
          </label>

          {isCorePermission ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Essa é uma permissão principal do nucon. O código fica protegido para não quebrar acessos já existentes, mas a descrição pode ser refinada.
            </div>
          ) : null}

          {!permission ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Dica: prefira códigos simples e consistentes. Hoje o nucon já reconhece códigos como{' '}
              <span className="font-mono">{PERMISSIONS.slice(0, 3).join(', ')}</span>.
            </div>
          ) : null}

          <Button className="w-full" type="submit">
            {permission ? 'Salvar permissão' : 'Criar permissão'}
          </Button>
        </form>
      </div>
    </div>
  );
}
