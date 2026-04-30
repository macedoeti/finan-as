'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { FinancialCategorySummary } from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import { CATEGORY_TYPE_LABELS } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface CategoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  category: FinancialCategorySummary | null;
}

interface CategoryFormValues {
  name: string;
  type: FinancialCategorySummary['type'];
  icon?: string;
  color?: string;
  sortOrder: number;
  isActive: boolean;
}

export function CategoryDrawer({ isOpen, onClose, onSuccess, category }: CategoryDrawerProps) {
  const { showToast } = useFeedback();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    defaultValues: {
      name: '',
      type: 'EXPENSE',
      icon: '',
      color: '#127b4a',
      sortOrder: 0,
      isActive: true,
    },
  });

  useEffect(() => {
    setSubmitError(null);
    reset({
      name: category?.name ?? '',
      type: category?.type ?? 'EXPENSE',
      icon: category?.icon ?? '',
      color: category?.color ?? '#127b4a',
      sortOrder: category?.sortOrder ?? 0,
      isActive: category?.isActive ?? true,
    });
  }, [category, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);

    try {
      if (category) {
        await apiClient.patch(`/financial-categories/${category.id}`, values);
        showToast({
          tone: 'success',
          title: 'Categoria atualizada',
          description: 'A categoria foi atualizada com sucesso.',
        });
      } else {
        await apiClient.post('/financial-categories', {
          name: values.name,
          type: values.type,
          icon: values.icon,
          color: values.color,
          sortOrder: values.sortOrder,
          isActive: values.isActive,
        });
        showToast({
          tone: 'success',
          title: 'Categoria criada',
          description: 'A nova categoria já está disponível para uso.',
        });
      }

      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setSubmitError(
        getUserFacingErrorMessage(
          error,
          'Não conseguimos salvar a categoria agora. Revise os dados e tente novamente.',
        ),
      );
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
              {category ? 'Editar categoria' : 'Nova categoria'}
            </h2>
            <p className="text-sm text-slate-500">
              Organize receitas e despesas de forma simples e clara.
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
          {submitError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {submitError}
            </div>
          ) : null}

          <Input
            label="Nome da categoria"
            placeholder="Ex.: Moradia, Alimentação ou Salário"
            error={errors.name?.message}
            {...register('name', {
              required: 'Escolha um nome claro para essa categoria.',
              validate: (value) =>
                value.trim().length > 0 || 'Escolha um nome claro para essa categoria.',
            })}
          />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              {...register('type', {
                required: 'Escolha se essa categoria será usada em receitas ou despesas.',
              })}
            >
              {Object.entries(CATEGORY_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {errors.type?.message ? (
              <span className="text-xs text-red-600">{errors.type.message}</span>
            ) : null}
          </label>

          <Input label="Ícone" placeholder="Ex.: casa, mercado, trabalho" {...register('icon')} />
          <Input label="Cor" type="color" {...register('color')} />
          <Input
            label="Ordem de exibição"
            type="number"
            error={errors.sortOrder?.message}
            {...register('sortOrder', {
              valueAsNumber: true,
              validate: (value) =>
                Number.isInteger(value) && value >= 0
                  ? true
                  : 'Use um número inteiro igual ou maior que zero.',
            })}
          />

          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('isActive')} />
            Mostrar essa categoria como ativa
          </label>

          <Button className="w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Salvando categoria...' : 'Salvar categoria'}
          </Button>
        </form>
      </div>
    </div>
  );
}
