'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { FamilyMemberSummary, FinancialAccountSummary } from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import { FAMILY_RELATIONSHIP_LABELS, formatCurrencyInput, parseCurrencyInput } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface FamilyMemberDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  member: FamilyMemberSummary | null;
  accounts: FinancialAccountSummary[];
}

interface FamilyMemberFormValues {
  name: string;
  relationship: FamilyMemberSummary['relationship'];
  birthDate?: string;
  isDependent: boolean;
  livesWithUser: boolean;
  paysPension: boolean;
  pensionAmount?: number;
  pensionDay?: number;
  pensionAccountId?: string;
  autoCreatePensionExpense: boolean;
  estimatedMonthlyCost?: number;
  notes?: string;
}

function toInputDate(value: string | null) {
  return value ? value.slice(0, 10) : '';
}

export function FamilyMemberDrawer({ isOpen, onClose, onSuccess, member, accounts }: FamilyMemberDrawerProps) {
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
  } =
    useForm<FamilyMemberFormValues>({
      defaultValues: {
        name: '',
        relationship: 'CHILD',
        birthDate: '',
        isDependent: true,
        livesWithUser: true,
        paysPension: false,
        pensionAmount: undefined,
        pensionDay: undefined,
        pensionAccountId: '',
        autoCreatePensionExpense: false,
        estimatedMonthlyCost: undefined,
        notes: '',
      },
    });
  const paysPension = watch('paysPension');
  const autoCreatePensionExpense = watch('autoCreatePensionExpense');

  useEffect(() => {
    setSubmitError(null);
    reset({
      name: member?.name ?? '',
      relationship: member?.relationship ?? 'CHILD',
      birthDate: toInputDate(member?.birthDate ?? null),
      isDependent: member?.isDependent ?? true,
      livesWithUser: member?.livesWithUser ?? true,
      paysPension: member?.paysPension ?? false,
      pensionAmount: member?.pensionAmount ?? undefined,
      pensionDay: member?.pensionDay ?? undefined,
      pensionAccountId: member?.pensionAccountId ?? '',
      autoCreatePensionExpense: member?.autoCreatePensionExpense ?? false,
      estimatedMonthlyCost: member?.estimatedMonthlyCost ?? undefined,
      notes: member?.notes ?? '',
    });
  }, [member, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const payload = {
        ...values,
        birthDate: values.birthDate || undefined,
        pensionAmount: values.paysPension ? values.pensionAmount ?? undefined : undefined,
        pensionDay: values.paysPension ? values.pensionDay ?? undefined : undefined,
        pensionAccountId: values.paysPension ? values.pensionAccountId || undefined : undefined,
        autoCreatePensionExpense: values.paysPension ? values.autoCreatePensionExpense : false,
        estimatedMonthlyCost: values.estimatedMonthlyCost ?? undefined,
      };
      if (member) {
        await apiClient.patch(`/family-members/${member.id}`, payload);
        showToast({ tone: 'success', title: 'Cadastro atualizado', description: 'As informações da família foram atualizadas.' });
      } else {
        await apiClient.post('/family-members', payload);
        showToast({ tone: 'success', title: 'Pessoa adicionada', description: 'Esse vínculo já entrou na sua gestão da vida financeira.' });
      }
      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setSubmitError(getUserFacingErrorMessage(error, 'Não conseguimos salvar esse cadastro agora.'));
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-sm">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">{member ? 'Ajustar vínculo' : 'Nova pessoa da família'}</h2>
            <p className="text-sm text-slate-500">Inclua filhos, dependentes e pessoas que impactam sua vida financeira.</p>
          </div>
          <Button variant="ghost" onClick={onClose}>Fechar</Button>
        </div>
        <form className="space-y-4" onSubmit={(event) => { void onSubmit(event); }}>
          {submitError ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{submitError}</div> : null}
          <Input label="Nome" error={errors.name?.message} placeholder="Ex.: João ou Maria" {...register('name', { required: 'Informe o nome da pessoa.' })} />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Vínculo
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('relationship')}>
              {Object.entries(FAMILY_RELATIONSHIP_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <Input label="Data de nascimento" type="date" {...register('birthDate')} />
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('isDependent')} />
            Considerar essa pessoa como dependente
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('livesWithUser')} />
            Essa pessoa mora comigo
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('paysPension')} />
            Existe pagamento de pensão ou apoio financeiro mensal
          </label>

          {paysPension ? (
            <div className="space-y-4 rounded-3xl border border-rose-100 bg-rose-50/70 p-4">
              <Controller
                control={control}
                name="pensionAmount"
                render={({ field }) => (
                  <Input
                    label="Valor mensal da pensão"
                    inputMode="numeric"
                    placeholder="R$ 0,00"
                    error={errors.pensionAmount?.message}
                    value={field.value ? formatCurrencyInput(String(field.value * 100)) : ''}
                    onBlur={field.onBlur}
                    onChange={(event) => field.onChange(parseCurrencyInput(event.target.value))}
                  />
                )}
              />
              <Input
                label="Dia do pagamento"
                type="number"
                placeholder="Ex.: 10"
                error={errors.pensionDay?.message}
                {...register('pensionDay', {
                  valueAsNumber: true,
                  validate: (value) =>
                    !paysPension ||
                    (value !== undefined && value >= 1 && value <= 31) ||
                    'Escolha um dia entre 1 e 31.',
                })}
              />
              <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                Conta usada no pagamento
                <select
                  className="rounded-xl border border-slate-300 px-3 py-2.5"
                  {...register('pensionAccountId', {
                    validate: (value) =>
                      !autoCreatePensionExpense || Boolean(value) || 'Escolha a conta que deve registrar essa despesa.',
                  })}
                >
                  <option value="">Escolha uma conta</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
                {errors.pensionAccountId?.message ? (
                  <span className="text-xs text-red-600">{errors.pensionAccountId.message}</span>
                ) : null}
              </label>
              <label className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white p-3 text-sm font-medium text-slate-700">
                <input type="checkbox" {...register('autoCreatePensionExpense')} />
                Transformar esse pagamento em despesa mensal automática
              </label>
            </div>
          ) : null}

          <Controller
            control={control}
            name="estimatedMonthlyCost"
            render={({ field }) => (
              <Input
                label="Custo mensal estimado"
                inputMode="numeric"
                placeholder="R$ 0,00"
                value={field.value ? formatCurrencyInput(String(field.value * 100)) : ''}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(parseCurrencyInput(event.target.value))}
              />
            )}
          />
          <Input label="Observações" placeholder="Campo opcional" {...register('notes')} />
          <Button className="w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Salvando cadastro...' : 'Salvar cadastro'}
          </Button>
        </form>
      </div>
    </div>
  );
}
