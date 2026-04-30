'use client';

import { useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useAuth } from '@/providers/auth-provider';
import { useFeedback } from '@/providers/feedback-provider';
import { useSettings } from '@/hooks/use-settings';

export default function SettingsPage() {
  const { data, error, reload } = useSettings();
  const { permissions } = useAuth();
  const { showToast } = useFeedback();
  const [testEmail, setTestEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const canManageEmail = permissions.includes('access-request:manage');

  async function submitTestEmail() {
    if (!testEmail.trim()) {
      showToast({
        tone: 'info',
        title: 'Informe um e-mail para teste',
        description: 'Digite o endereço que deve receber a mensagem de validação.',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiClient.post<{ message: string }>('/settings/email/test', {
        email: testEmail,
      });
      showToast({
        tone: 'success',
        title: 'Teste enviado com sucesso',
        description: response.message,
      });
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível enviar o teste',
        description: getUserFacingErrorMessage(
          caughtError,
          'Confira a configuração e tente novamente em instantes.',
        ),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-[2rem] bg-white/90">
        <h1 className="text-2xl font-bold text-ink">Configurações</h1>
        <p className="mt-2 text-sm text-slate-500">
          Reúna informações importantes da operação e acompanhe a prontidão do canal de e-mail do nucon.
        </p>
      </Card>

      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-[2rem] bg-white/90">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Aplicação</p>
            <p className="mt-2 font-semibold text-ink">{data?.appName}</p>
          </div>
        </Card>
        <Card className="rounded-[2rem] bg-white/90">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Suporte</p>
            <p className="mt-2 font-semibold text-ink">{data?.supportEmail}</p>
          </div>
        </Card>
      </div>

      <Card className="rounded-[2rem] bg-white/90">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
                Entrega de e-mail
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-ink">
                Saúde do canal de comunicação
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                Este é o canal usado para liberar senhas provisórias, validar o primeiro acesso e sustentar uma comunicação mais segura com seus clientes.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Situação</p>
                <p
                  className={`mt-2 text-sm font-semibold ${
                    data?.emailDelivery.configured ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {data?.emailDelivery.configured ? 'Pronto para enviar' : 'Configuração pendente'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Remetente</p>
                <p className="mt-2 text-sm font-semibold text-ink">
                  {data?.emailDelivery.fromEmail ?? 'Ainda não definido'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Servidor</p>
                <p className="mt-2 text-sm font-semibold text-ink">
                  {data?.emailDelivery.hostLabel ?? 'Ainda não definido'}
                </p>
              </div>
            </div>
          </div>

          {canManageEmail ? (
            <div className="w-full max-w-md rounded-[1.75rem] border border-brand-100 bg-brand-50/70 p-5">
              <p className="text-sm font-semibold text-ink">Enviar e-mail de teste</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Valide agora se a configuração está funcionando antes de aprovar novos acessos.
              </p>

              <div className="mt-4 space-y-3">
                <Input
                  label="Destinatário do teste"
                  placeholder="voce@empresa.com"
                  type="email"
                  value={testEmail}
                  onChange={(event) => setTestEmail(event.target.value)}
                />
                <div className="flex gap-3">
                  <Button
                    className="flex-1"
                    disabled={isSubmitting}
                    onClick={() => void submitTestEmail()}
                  >
                    {isSubmitting ? 'Enviando teste...' : 'Enviar teste'}
                  </Button>
                  <Button variant="ghost" onClick={() => void reload()}>
                    Atualizar
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
