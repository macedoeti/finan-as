'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { FinancialAccountSummary } from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import {
  ACCOUNT_TYPE_LABELS,
  formatCurrencyInput,
  parseCurrencyInput,
} from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface AccountDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  account: FinancialAccountSummary | null;
}

interface AccountFormValues {
  name: string;
  type: FinancialAccountSummary['type'];
  institution?: string;
  initialBalance: number;
  color?: string;
  isActive: boolean;
}

export function AccountDrawer({ isOpen, onClose, onSuccess, account }: AccountDrawerProps) {
  const { showToast } = useFeedback();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues>({
    defaultValues: {
      name: '',
      type: 'CHECKING',
      institution: '',
      initialBalance: 0,
      color: '#127b4a',
      isActive: true,
    },
  });

  useEffect(() => {
    setSubmitError(null);
    reset({
      name: account?.name ?? '',
      type: account?.type ?? 'CHECKING',
      institution: account?.institution ?? '',
      initialBalance: account?.initialBalance ?? 0,
      color: account?.color ?? '#127b4a',
      isActive: account?.isActive ?? true,
    });
  }, [account, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);

    try {
      if (account) {
        await apiClient.patch(`/financial-accounts/${account.id}`, values);
        showToast({
          tone: 'success',
          title: 'Conta atualizada',
          description: 'As informações da conta foram salvas com sucesso.',
        });
      } else {
        await apiClient.post('/financial-accounts', {
          name: values.name,
          type: values.type,
          institution: values.institution,
          initialBalance: values.initialBalance,
          color: values.color,
          isActive: values.isActive,
        });
        showToast({
          tone: 'success',
          title: 'Conta criada',
          description: 'Sua conta foi cadastrada com sucesso.',
        });
      }

      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setSubmitError(
        getUserFacingErrorMessage(
          error,
          'Não conseguimos salvar a conta agora. Revise os dados e tente novamente.',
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
              {account ? 'Editar conta' : 'Nova conta'}
            </h2>
            <p className="text-sm text-slate-500">
              Cadastre a conta em que você acompanha seu dinheiro e seu saldo.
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
            label="Nome da conta"
            placeholder="Ex.: Nubank, Carteira ou Conta principal"
            error={errors.name?.message}
            {...register('name', {
              required: 'Dê um nome para essa conta para você reconhecê-la com facilidade.',
              validate: (value) =>
                value.trim().length > 0 || 'Dê um nome para essa conta para você reconhecê-la com facilidade.',
            })}
          />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo de conta
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              {...register('type', {
                required: 'Escolha o tipo da conta para organizarmos melhor sua vida financeira.',
              })}
            >
              {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {errors.type?.message ? (
              <span className="text-xs text-red-600">{errors.type.message}</span>
            ) : null}
          </label>

          <Input
            label="Instituição"
            placeholder="Ex.: Banco do Brasil, Itaú, dinheiro em mãos"
            error={errors.institution?.message}
            {...register('institution')}
          />
          <Controller
            control={control}
            name="initialBalance"
            rules={{
              validate: (value) =>
                Number.isFinite(value) && value >= 0
                  ? true
                  : 'Informe um saldo inicial válido. Se preferir, use R$ 0,00 por enquanto.',
            }}
            render={({ field }) => (
              <Input
                label="Saldo inicial"
                inputMode="numeric"
                placeholder="R$ 0,00"
                error={errors.initialBalance?.message}
                value={field.value ? formatCurrencyInput(String(field.value * 100)) : ''}
                onBlur={field.onBlur}
                onChange={(event) => {
                  field.onChange(parseCurrencyInput(event.target.value));
                }}
              />
            )}
          />
          <Input label="Cor" type="color" {...register('color')} />

          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('isActive')} />
            Mostrar essa conta como ativa
          </label>

          <Button className="w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Salvando conta...' : 'Salvar conta'}
          </Button>
        </form>
      </div>
    </div>
  );
}
