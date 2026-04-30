'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { AssetSummary } from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import { ASSET_TYPE_LABELS, formatCurrencyInput, parseCurrencyInput } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface AssetDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  asset: AssetSummary | null;
}

interface AssetFormValues {
  name: string;
  type: AssetSummary['type'];
  currentValue: number;
  acquisitionDate?: string;
  ownerName?: string;
  notes?: string;
  isActive: boolean;
}

function toInputDate(value: string | null) {
  return value ? value.slice(0, 10) : '';
}

export function AssetDrawer({ isOpen, onClose, onSuccess, asset }: AssetDrawerProps) {
  const { showToast } = useFeedback();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { control, register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } =
    useForm<AssetFormValues>({
      defaultValues: {
        name: '',
        type: 'MOVABLE',
        currentValue: 0,
        acquisitionDate: '',
        ownerName: '',
        notes: '',
        isActive: true,
      },
    });

  useEffect(() => {
    setSubmitError(null);
    reset({
      name: asset?.name ?? '',
      type: asset?.type ?? 'MOVABLE',
      currentValue: asset?.currentValue ?? 0,
      acquisitionDate: toInputDate(asset?.acquisitionDate ?? null),
      ownerName: asset?.ownerName ?? '',
      notes: asset?.notes ?? '',
      isActive: asset?.isActive ?? true,
    });
  }, [asset, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const payload = {
        ...values,
        currentValue: Number(values.currentValue),
        acquisitionDate: values.acquisitionDate || undefined,
      };
      if (asset) {
        await apiClient.patch(`/assets/${asset.id}`, payload);
        showToast({ tone: 'success', title: 'Patrimônio atualizado', description: 'Os dados do item patrimonial foram ajustados.' });
      } else {
        await apiClient.post('/assets', payload);
        showToast({ tone: 'success', title: 'Patrimônio cadastrado', description: 'O item patrimonial já faz parte da sua visão financeira.' });
      }
      onSuccess();
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setSubmitError(getUserFacingErrorMessage(error, 'Não conseguimos salvar o patrimônio agora.'));
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-sm">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">{asset ? 'Ajustar patrimônio' : 'Novo patrimônio'}</h2>
            <p className="text-sm text-slate-500">Cadastre bens e posições para acompanhar a construção do seu patrimônio.</p>
          </div>
          <Button variant="ghost" onClick={onClose}>Fechar</Button>
        </div>
        <form className="space-y-4" onSubmit={(event) => { void onSubmit(event); }}>
          {submitError ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{submitError}</div> : null}
          <Input label="Nome do patrimônio" error={errors.name?.message} placeholder="Ex.: Apartamento, carro, reserva de emergência" {...register('name', { required: 'Dê um nome para este patrimônio.' })} />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" {...register('type')}>
              {Object.entries(ASSET_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <Controller
            control={control}
            name="currentValue"
            rules={{ validate: (value) => value >= 0 || 'Informe um valor válido.' }}
            render={({ field }) => (
              <Input
                label="Valor atual"
                inputMode="numeric"
                error={errors.currentValue?.message}
                placeholder="R$ 0,00"
                value={field.value ? formatCurrencyInput(String(field.value * 100)) : ''}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(parseCurrencyInput(event.target.value))}
              />
            )}
          />
          <Input label="Data de aquisição" type="date" {...register('acquisitionDate')} />
          <Input label="Titular" placeholder="Ex.: Danilo ou Família" {...register('ownerName')} />
          <Input label="Observações" placeholder="Campo opcional" {...register('notes')} />
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-sm font-medium text-slate-700">
            <input type="checkbox" {...register('isActive')} />
            Manter esse patrimônio ativo
          </label>
          <Button className="w-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Salvando patrimônio...' : 'Salvar patrimônio'}
          </Button>
        </form>
      </div>
    </div>
  );
}
