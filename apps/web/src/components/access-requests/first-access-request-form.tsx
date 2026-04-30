'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { Button, Card, Input } from '@acme/ui';
import { apiClient } from '@/lib/api-client';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import { formatCpf, formatPhone, INCOME_RANGE_LABELS } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

interface FirstAccessRequestValues {
  name: string;
  phone: string;
  cpf: string;
  birthDate: string;
  incomeRange: keyof typeof INCOME_RANGE_LABELS;
  howDidKnow: string;
}

export function FirstAccessRequestForm() {
  const router = useRouter();
  const { showToast } = useFeedback();
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FirstAccessRequestValues>({
    defaultValues: {
      name: '',
      phone: '',
      cpf: '',
      birthDate: '',
      incomeRange: 'FROM_1000_TO_5000',
      howDidKnow: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await apiClient.post('/access-requests/public', {
        name: values.name,
        phone: values.phone,
        cpf: values.cpf,
        birthDate: values.birthDate,
        incomeRange: values.incomeRange,
        howDidKnow: values.howDidKnow,
      });
      reset();
      setShowSuccessModal(true);
    } catch (error) {
      applyServerFieldErrors(error, setError);
      showToast({
        tone: 'error',
        title: 'Não foi possível enviar sua solicitação',
        description: getUserFacingErrorMessage(
          error,
          'Tente novamente em alguns instantes.',
        ),
      });
    }
  });

  return (
    <Card className="w-full max-w-xl rounded-[2rem] border-white/70 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.12)]">
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
          Meu primeiro acesso
        </p>
        <h2 className="text-3xl font-extrabold text-ink">
          Quero fazer parte de uma comunidade que cria o futuro junto com o nucon
        </h2>
        <p className="text-sm leading-6 text-slate-500">
          Preencha seus dados para solicitar acesso. Depois da análise, nossa equipe segue com a aprovação e te aproxima de uma nova fase da sua vida financeira.
        </p>
      </div>

      <form
        className="mt-8 space-y-4"
        onSubmit={(event) => {
          void onSubmit(event);
        }}
      >
        <Input
          label="Seu nome"
          placeholder="Como você gostaria de ser chamado"
          error={errors.name?.message}
          {...register('name', {
            required: 'Conte para a gente seu nome.',
            validate: (value) => value.trim().length >= 3 || 'Digite seu nome completo ou ao menos o primeiro nome.',
          })}
        />

        <Controller
          control={control}
          name="phone"
          rules={{
            required: 'Informe seu telefone para entrarmos em contato.',
            validate: (value) =>
              value.replace(/\D/g, '').length >= 10 || 'Digite um telefone válido com DDD.',
          }}
          render={({ field }) => (
            <Input
              label="Telefone"
              inputMode="tel"
              placeholder="(11) 99999-9999"
              error={errors.phone?.message}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(event) => field.onChange(formatPhone(event.target.value))}
            />
          )}
        />

        <Controller
          control={control}
          name="cpf"
          rules={{
            required: 'Informe seu CPF para análise do pedido.',
            validate: (value) =>
              value.replace(/\D/g, '').length === 11 || 'Digite um CPF válido com 11 números.',
          }}
          render={({ field }) => (
            <Input
              label="CPF"
              inputMode="numeric"
              placeholder="000.000.000-00"
              error={errors.cpf?.message}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(event) => field.onChange(formatCpf(event.target.value))}
            />
          )}
        />

        <Input
          label="Data de nascimento"
          type="date"
          error={errors.birthDate?.message}
          {...register('birthDate', {
            required: 'Informe sua data de nascimento.',
          })}
        />

        <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
          Faixa de renda
          <select
            className="rounded-xl border border-slate-300 px-3 py-2.5"
            {...register('incomeRange', {
              required: 'Escolha a faixa de renda que melhor representa sua realidade hoje.',
            })}
          >
            {Object.entries(INCOME_RANGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {errors.incomeRange?.message ? (
            <span className="text-xs text-red-600">{errors.incomeRange.message}</span>
          ) : null}
        </label>

        <Input
          label="Como nos conheceu?"
          placeholder="Ex.: indicação, Instagram, evento, amigo, pesquisa no Google"
          error={errors.howDidKnow?.message}
          {...register('howDidKnow', {
            required: 'Conte como você conheceu o nucon.',
            validate: (value) => value.trim().length >= 2 || 'Esse campo precisa de uma resposta rápida, mas real.',
          })}
        />

        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Enviando solicitação...' : 'Solicitar meu acesso'}
        </Button>
      </form>

      {showSuccessModal ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <div className="celebration-pop relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/80 bg-white px-6 py-7 text-center shadow-[0_28px_90px_rgba(15,23,42,0.18)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(circle_at_top,rgba(18,123,74,0.16),transparent_60%)]" />

            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="confetti-piece left-[10%] top-[18%] h-3 w-3 bg-amber-300" />
              <span className="confetti-piece confetti-delay-1 left-[22%] top-[10%] h-2.5 w-2.5 bg-brand-400" />
              <span className="confetti-piece confetti-delay-2 left-[32%] top-[16%] h-3 w-3 bg-sky-300" />
              <span className="confetti-piece confetti-delay-3 right-[28%] top-[12%] h-2.5 w-2.5 bg-rose-300" />
              <span className="confetti-piece confetti-delay-4 right-[16%] top-[18%] h-3 w-3 bg-emerald-300" />
              <span className="confetti-piece confetti-delay-2 right-[8%] top-[8%] h-2.5 w-2.5 bg-yellow-300" />
            </div>

            <div className="relative mx-auto flex h-36 w-36 items-end justify-center">
              <div className="champagne-glow absolute inset-0 rounded-full" />
              <div className="champagne-burst absolute left-1/2 top-3 h-20 w-20 -translate-x-1/2 rounded-full" />
              <span className="sparkle sparkle-lg left-6 top-5" />
              <span className="sparkle sparkle-sm left-2 top-14" />
              <span className="sparkle sparkle-md right-5 top-6" />
              <span className="sparkle sparkle-sm right-1 top-14" />
              <span className="sparkle sparkle-sm left-12 top-1" />

              <div className="relative z-10 flex flex-col items-center">
                <div className="champagne-pop mb-1 text-4xl">🍾</div>
                <div className="flex gap-2 text-2xl">
                  <span className="toast-float toast-delay-1">🥂</span>
                  <span className="toast-float toast-delay-2">✨</span>
                </div>
              </div>
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">
              Bem-vindo ao nucon
            </p>
            <h3 className="mt-3 text-3xl font-extrabold text-ink">
              Seu pedido abriu um novo capítulo.
            </h3>
            <p className="mt-4 text-sm leading-7 text-slate-500">
              Sua solicitação foi recebida com sucesso. A partir daqui, você está entrando em um
              mundo de mais clareza, organização e decisões financeiras melhores.
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              Quando quiser seguir, toque em <span className="font-semibold text-ink">Prosseguir</span> para voltar à página inicial enquanto nossa equipe cuida da análise do seu acesso.
            </p>
            <div className="mt-6">
              <Button
                className="w-full"
                onClick={() => {
                  router.push('/');
                }}
              >
                Prosseguir
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
