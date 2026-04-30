'use client';

import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type {
  FinancialAccountSummary,
  FinancialCategorySummary,
  FinancialEntrySummary,
  RecurrenceEndMode,
  RecurrenceIntervalUnit,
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

interface FinancialEntryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  direction: 'INCOME' | 'EXPENSE';
  entry: FinancialEntrySummary | null;
  accounts: FinancialAccountSummary[];
  categories: FinancialCategorySummary[];
  titleSuggestions: string[];
}

interface FinancialEntryFormValues {
  direction: 'INCOME' | 'EXPENSE';
  title: string;
  description?: string;
  amount: number;
  transactionDate: string;
  competencyDate: string;
  status: FinancialEntrySummary['status'];
  accountId: string;
  categoryId: string;
  notes?: string;
  createRecurrence: boolean;
  recurrenceIntervalValue: number;
  recurrenceIntervalUnit: RecurrenceIntervalUnit;
  recurrenceEndMode: RecurrenceEndMode;
  recurrenceEndDate?: string;
  recurrenceOccurrenceLimit?: number;
}

function toInputDate(value: string) {
  return value.slice(0, 10);
}

export function FinancialEntryDrawer({
  isOpen,
  onClose,
  onSuccess,
  direction,
  entry,
  accounts,
  categories,
  titleSuggestions,
}: FinancialEntryDrawerProps) {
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
  } = useForm<FinancialEntryFormValues>({
    defaultValues: {
      direction,
      title: '',
      description: '',
      amount: 0,
      transactionDate: new Date().toISOString().slice(0, 10),
      competencyDate: new Date().toISOString().slice(0, 10),
      status: 'REALIZED',
      accountId: '',
      categoryId: '',
      notes: '',
      createRecurrence: false,
      recurrenceIntervalValue: 1,
      recurrenceIntervalUnit: 'MONTH',
      recurrenceEndMode: 'NEVER',
      recurrenceEndDate: '',
      recurrenceOccurrenceLimit: undefined,
    },
  });
  const createRecurrence = watch('createRecurrence');
  const recurrenceEndMode = watch('recurrenceEndMode');

  const hasRequiredReferences = useMemo(
    () => accounts.length > 0 && categories.length > 0,
    [accounts.length, categories.length],
  );

  useEffect(() => {
    setSubmitError(null);
    reset({
      direction,
      title: entry?.title ?? '',
      description: entry?.description ?? '',
      amount: entry?.amount ?? 0,
      transactionDate: entry ? toInputDate(entry.transactionDate) : new Date().toISOString().slice(0, 10),
      competencyDate: entry ? toInputDate(entry.competencyDate) : new Date().toISOString().slice(0, 10),
      status: entry?.status ?? 'REALIZED',
      accountId: entry?.account.id ?? accounts[0]?.id ?? '',
      categoryId: entry?.category.id ?? categories[0]?.id ?? '',
      notes: entry?.notes ?? '',
      createRecurrence: false,
      recurrenceIntervalValue: entry?.recurrence?.intervalValue ?? 1,
      recurrenceIntervalUnit: entry?.recurrence?.intervalUnit ?? 'MONTH',
      recurrenceEndMode: entry?.recurrence?.endMode ?? 'NEVER',
      recurrenceEndDate: '',
      recurrenceOccurrenceLimit: undefined,
    });
  }, [accounts, categories, direction, entry, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);

    try {
      const payload = {
        direction: values.direction,
        title: values.title,
        description: values.description,
        amount: Number(values.amount),
        transactionDate: values.transactionDate,
        competencyDate: values.competencyDate,
        status: values.status,
        accountId: values.accountId,
        categoryId: values.categoryId,
        notes: values.notes,
        createRecurrence: !entry && values.createRecurrence,
        recurrence:
          !entry && values.createRecurrence
            ? {
                direction: values.direction,
                title: values.title,
                description: values.description,
                amount: Number(values.amount),
                startDate: values.transactionDate,
                intervalValue: values.recurrenceIntervalValue,
                intervalUnit: values.recurrenceIntervalUnit,
                endMode: values.recurrenceEndMode,
                endDate:
                  values.recurrenceEndMode === 'UNTIL_DATE'
                    ? values.recurrenceEndDate
                    : undefined,
                occurrenceLimit:
                  values.recurrenceEndMode === 'AFTER_OCCURRENCES'
                    ? values.recurrenceOccurrenceLimit
                    : undefined,
                status: values.status,
                accountId: values.accountId,
                categoryId: values.categoryId,
                notes: values.notes,
                isActive: true,
              }
            : undefined,
      };

      if (entry) {
        await apiClient.patch(`/financial-entries/${entry.id}`, payload);
        showToast({
          tone: 'success',
          title: direction === 'INCOME' ? 'Receita atualizada' : 'Despesa atualizada',
          description: 'As alterações foram salvas com sucesso.',
        });
      } else {
        await apiClient.post('/financial-entries', payload);
        showToast({
          tone: 'success',
          title: direction === 'INCOME' ? 'Receita registrada' : 'Despesa registrada',
          description:
            direction === 'INCOME'
              ? 'A nova entrada foi registrada com sucesso.'
              : 'O novo gasto foi registrado com sucesso.',
        });
      }

      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setSubmitError(
        getUserFacingErrorMessage(
          error,
          `Não conseguimos salvar ${direction === 'INCOME' ? 'a receita' : 'a despesa'} agora. Revise os dados e tente novamente.`,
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
              {entry
                ? direction === 'INCOME'
                  ? 'Editar receita'
                  : 'Editar despesa'
                : direction === 'INCOME'
                  ? 'Nova receita'
                  : 'Nova despesa'}
            </h2>
            <p className="text-sm text-slate-500">
              Registre esse lançamento com clareza para acompanhar sua vida financeira.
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

          {entry?.recurrence ? (
            <div className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
              Este lançamento faz parte de uma rotina recorrente. Se quiser mudar a frequência ou o
              prazo, ajuste isso na tela de <strong>Recorrências</strong>.
            </div>
          ) : null}

          {!hasRequiredReferences ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Antes de registrar {direction === 'INCOME' ? 'uma receita' : 'uma despesa'}, crie
              pelo menos uma conta e uma categoria.
            </div>
          ) : null}

          <Input
            label="Nome do lançamento"
            placeholder={direction === 'INCOME' ? 'Ex.: Salário de abril' : 'Ex.: Supermercado'}
            list={`${direction.toLowerCase()}-title-suggestions`}
            error={errors.title?.message}
            {...register('title', {
              required: 'Dê um nome simples para identificar esse lançamento.',
              validate: (value) =>
                value.trim().length > 0 || 'Dê um nome simples para identificar esse lançamento.',
            })}
          />
          <datalist id={`${direction.toLowerCase()}-title-suggestions`}>
            {titleSuggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
          <Input label="Descrição" placeholder="Se quiser, adicione um detalhe extra" {...register('description')} />
          <Controller
            control={control}
            name="amount"
            rules={{
              required: 'Informe o valor para registrar esse lançamento.',
              validate: (value) =>
                Number.isFinite(value) && value > 0 ? true : 'Informe um valor maior que zero.',
            }}
            render={({ field }) => (
              <Input
                label="Valor"
                inputMode="numeric"
                placeholder="R$ 0,00"
                error={errors.amount?.message}
                value={field.value ? formatCurrencyInput(String(field.value * 100)) : ''}
                onBlur={field.onBlur}
                onChange={(event) => {
                  field.onChange(parseCurrencyInput(event.target.value));
                }}
              />
            )}
          />
          <Input
            label="Data da movimentação"
            error={errors.transactionDate?.message}
            type="date"
            {...register('transactionDate', {
              required: 'Escolha a data em que esse valor entrou ou saiu.',
            })}
          />
          <Input
            label="Mês de referência"
            error={errors.competencyDate?.message}
            type="date"
            {...register('competencyDate', {
              required: 'Informe o mês de referência para manter seus relatórios corretos.',
            })}
          />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Conta
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              {...register('accountId', {
                required: 'Escolha em qual conta esse lançamento deve aparecer.',
              })}
            >
              {!accounts.length ? <option value="">Nenhuma conta disponível</option> : null}
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
            {errors.accountId?.message ? (
              <span className="text-xs text-red-600">{errors.accountId.message}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Categoria
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              {...register('categoryId', {
                required: `Escolha uma categoria para organizar ${direction === 'INCOME' ? 'essa receita' : 'essa despesa'}.`,
              })}
            >
              {!categories.length ? <option value="">Nenhuma categoria disponível</option> : null}
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId?.message ? (
              <span className="text-xs text-red-600">{errors.categoryId.message}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Status
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('status')}>
              {Object.entries(ENTRY_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <Input label="Observações" placeholder="Campo opcional" {...register('notes')} />

          {!entry ? (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <label className="flex items-start gap-3 text-sm font-medium text-slate-700">
                <input className="mt-1" type="checkbox" {...register('createRecurrence')} />
                <span>
                  <span className="block font-semibold text-ink">Repetir automaticamente</span>
                  <span className="block text-slate-500">
                    Ideal para salário, aluguel, escola, assinaturas e outros compromissos que se
                    repetem.
                  </span>
                </span>
              </label>

              {createRecurrence ? (
                <div className="space-y-4 rounded-2xl border border-white/80 bg-white p-4 shadow-sm">
                  <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                    <Input
                      label="Repetir a cada"
                      type="number"
                      error={errors.recurrenceIntervalValue?.message}
                      {...register('recurrenceIntervalValue', {
                        valueAsNumber: true,
                        validate: (value) =>
                          value >= 1 || 'Escolha um intervalo válido para essa repetição.',
                      })}
                    />
                    <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                      Período
                      <select
                        className="rounded-xl border border-slate-300 px-3 py-2.5"
                        {...register('recurrenceIntervalUnit')}
                      >
                        {Object.entries(RECURRENCE_UNIT_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                    Duração da repetição
                    <select
                      className="rounded-xl border border-slate-300 px-3 py-2.5"
                      {...register('recurrenceEndMode')}
                    >
                      {Object.entries(RECURRENCE_END_MODE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {recurrenceEndMode === 'UNTIL_DATE' ? (
                    <Input
                      label="Repetir até"
                      type="date"
                      error={errors.recurrenceEndDate?.message}
                      {...register('recurrenceEndDate', {
                        validate: (value) =>
                          recurrenceEndMode !== 'UNTIL_DATE' ||
                          Boolean(value) ||
                          'Escolha a data final dessa recorrência.',
                      })}
                    />
                  ) : null}

                  {recurrenceEndMode === 'AFTER_OCCURRENCES' ? (
                    <Input
                      label="Quantidade de repetições"
                      type="number"
                      error={errors.recurrenceOccurrenceLimit?.message}
                      {...register('recurrenceOccurrenceLimit', {
                        valueAsNumber: true,
                        validate: (value) =>
                          recurrenceEndMode !== 'AFTER_OCCURRENCES' ||
                          Boolean(value && value >= 1) ||
                          'Informe quantas vezes essa rotina deve se repetir.',
                      })}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <Button className="w-full" disabled={isSubmitting || !hasRequiredReferences} type="submit">
            {isSubmitting
              ? `Salvando ${direction === 'INCOME' ? 'receita' : 'despesa'}...`
              : `Salvar ${direction === 'INCOME' ? 'receita' : 'despesa'}`}
          </Button>
        </form>
      </div>
    </div>
  );
}
