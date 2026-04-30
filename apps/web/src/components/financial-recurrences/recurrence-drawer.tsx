'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type {
  FinancialAccountSummary,
  FinancialCategorySummary,
  FinancialRecurrenceSummary,
} from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import {
  ENTRY_STATUS_LABELS,
  RECURRENCE_END_MODE_LABELS,
  RECURRENCE_UNIT_LABELS,
  formatCurrencyInput,
  parseCurrencyInput,
} from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface RecurrenceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  recurrence: FinancialRecurrenceSummary | null;
  accounts: FinancialAccountSummary[];
  categories: FinancialCategorySummary[];
}

interface RecurrenceFormValues {
  direction: 'INCOME' | 'EXPENSE';
  title: string;
  description?: string;
  amount: number;
  startDate: string;
  intervalValue: number;
  intervalUnit: FinancialRecurrenceSummary['intervalUnit'];
  endMode: FinancialRecurrenceSummary['endMode'];
  endDate?: string;
  occurrenceLimit?: number;
  status: FinancialRecurrenceSummary['status'];
  accountId: string;
  categoryId: string;
  notes?: string;
  isActive: boolean;
}

function toInputDate(value: string | null) {
  return value ? value.slice(0, 10) : '';
}

export function RecurrenceDrawer({
  isOpen,
  onClose,
  onSuccess,
  recurrence,
  accounts,
  categories,
}: RecurrenceDrawerProps) {
  const { showToast } = useFeedback();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RecurrenceFormValues>({
    defaultValues: {
      direction: 'EXPENSE',
      title: '',
      description: '',
      amount: 0,
      startDate: new Date().toISOString().slice(0, 10),
      intervalValue: 1,
      intervalUnit: 'MONTH',
      endMode: 'NEVER',
      endDate: '',
      occurrenceLimit: undefined,
      status: 'PLANNED',
      accountId: '',
      categoryId: '',
      notes: '',
      isActive: true,
    },
  });

  const direction = watch('direction');
  const endMode = watch('endMode');

  useEffect(() => {
    setSubmitError(null);
    reset({
      direction: recurrence?.direction ?? 'EXPENSE',
      title: recurrence?.title ?? '',
      description: recurrence?.description ?? '',
      amount: recurrence?.amount ?? 0,
      startDate: recurrence ? toInputDate(recurrence.startDate) : new Date().toISOString().slice(0, 10),
      intervalValue: recurrence?.intervalValue ?? 1,
      intervalUnit: recurrence?.intervalUnit ?? 'MONTH',
      endMode: recurrence?.endMode ?? 'NEVER',
      endDate: toInputDate(recurrence?.endDate ?? null),
      occurrenceLimit: recurrence?.occurrenceLimit ?? undefined,
      status: recurrence?.status ?? 'PLANNED',
      accountId: recurrence?.account.id ?? accounts[0]?.id ?? '',
      categoryId: recurrence?.category.id ?? categories[0]?.id ?? '',
      notes: recurrence?.notes ?? '',
      isActive: recurrence?.isActive ?? true,
    });
  }, [accounts, categories, recurrence, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const payload = {
        ...values,
        amount: Number(values.amount),
        endDate: values.endMode === 'UNTIL_DATE' ? values.endDate : undefined,
        occurrenceLimit: values.endMode === 'AFTER_OCCURRENCES' ? values.occurrenceLimit : undefined,
      };

      if (recurrence) {
        await apiClient.patch(`/financial-recurrences/${recurrence.id}`, payload);
        showToast({
          tone: 'success',
          title: 'Recorrência atualizada',
          description: 'A programação financeira foi ajustada com sucesso.',
        });
      } else {
        await apiClient.post('/financial-recurrences', payload);
        showToast({
          tone: 'success',
          title: 'Recorrência criada',
          description: 'Os próximos lançamentos dessa rotina já foram preparados.',
        });
      }

      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setSubmitError(
        getUserFacingErrorMessage(
          error,
          'Não conseguimos salvar essa recorrência agora. Revise os dados e tente novamente.',
        ),
      );
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-sm">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">
              {recurrence ? 'Ajustar recorrência' : 'Nova recorrência'}
            </h2>
            <p className="text-sm text-slate-500">
              Programe receitas ou despesas para não depender de cadastro manual todo mês.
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

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo de lançamento
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('direction')}>
              <option value="INCOME">Receita</option>
              <option value="EXPENSE">Despesa</option>
            </select>
          </label>

          <Input
            label="Nome da rotina"
            placeholder={direction === 'INCOME' ? 'Ex.: Salário mensal' : 'Ex.: Aluguel'}
            error={errors.title?.message}
            {...register('title', {
              required: 'Dê um nome para essa recorrência.',
            })}
          />

          <Input label="Descrição" placeholder="Se quiser, adicione um detalhe extra" {...register('description')} />

          <Controller
            control={control}
            name="amount"
            rules={{
              required: 'Informe o valor que será repetido.',
              validate: (value) => (value > 0 ? true : 'Informe um valor maior que zero.'),
            }}
            render={({ field }) => (
              <Input
                label="Valor"
                inputMode="numeric"
                placeholder="R$ 0,00"
                error={errors.amount?.message}
                value={field.value ? formatCurrencyInput(String(field.value * 100)) : ''}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(parseCurrencyInput(event.target.value))}
              />
            )}
          />

          <Input label="Data do primeiro lançamento" type="date" {...register('startDate')} />

          <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
            <Input
              label="A cada"
              type="number"
              error={errors.intervalValue?.message}
              {...register('intervalValue', {
                valueAsNumber: true,
                validate: (value) => value >= 1 || 'Use pelo menos 1.',
              })}
            />
            <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              Período
              <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('intervalUnit')}>
                {Object.entries(RECURRENCE_UNIT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Duração da recorrência
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('endMode')}>
              {Object.entries(RECURRENCE_END_MODE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {endMode === 'UNTIL_DATE' ? (
            <Input label="Repetir até" type="date" error={errors.endDate?.message} {...register('endDate')} />
          ) : null}

          {endMode === 'AFTER_OCCURRENCES' ? (
            <Input
              label="Quantidade de repetições"
              type="number"
              error={errors.occurrenceLimit?.message}
              {...register('occurrenceLimit', {
                valueAsNumber: true,
                validate: (value) => (value && value >= 1 ? true : 'Informe a quantidade de repetições.'),
              })}
            />
          ) : null}

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Conta
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('accountId')}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Categoria
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('categoryId')}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação padrão
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('status')}>
              {Object.entries(ENTRY_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <Input label="Observações" placeholder="Campo opcional" {...register('notes')} />

          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('isActive')} />
            Manter essa recorrência ativa
          </label>

          <Button className="w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Salvando recorrência...' : 'Salvar recorrência'}
          </Button>
        </form>
      </div>
    </div>
  );
}
