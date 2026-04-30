'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { AccessRequestSummary } from '@acme/types';
import { ApproveAccessRequestDialog } from '@/components/access-requests/approve-access-request-dialog';
import { formatDateTime } from '@acme/utils';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useAccessRequests } from '@/hooks/use-access-requests';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import {
  ACCESS_REQUEST_STATUS_LABELS,
  formatCpf,
  formatPhone,
  getAgeFromDate,
  INCOME_RANGE_LABELS,
  normalizeText,
} from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

export default function AccessRequestsPage() {
  const { showToast } = useFeedback();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>(
    'PENDING',
  );
  const [selectedRequest, setSelectedRequest] = useState<AccessRequestSummary | null>(null);
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approvalResult, setApprovalResult] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const { data, error, reload } = useAccessRequests(
    search,
    statusFilter === 'ALL' ? undefined : statusFilter,
  );

  const requests = useMemo(() => {
    const query = normalizeText(search);
    return (data?.data ?? []).filter((item) => {
      if (!query) {
        return true;
      }

      return (
        normalizeText(item.name).includes(query) ||
        normalizeText(item.howDidKnow).includes(query) ||
        item.cpf.includes(query.replace(/\D/g, ''))
      );
    });
  }, [data?.data, search]);

  const counters = useMemo(
    () => ({
      pending: (data?.data ?? []).filter((item) => item.status === 'PENDING').length,
      approved: (data?.data ?? []).filter((item) => item.status === 'APPROVED').length,
      rejected: (data?.data ?? []).filter((item) => item.status === 'REJECTED').length,
    }),
    [data?.data],
  );

  async function submitApproval(payload: { email: string; roleIds: string[] }) {
    if (!selectedRequest) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiClient.patch<{
        request: AccessRequestSummary;
        userEmail: string;
      }>(`/access-requests/${selectedRequest.id}/approve`, payload);
      showToast({
        tone: 'success',
        title: 'Solicitação aprovada',
        description: `O acesso foi criado e a senha provisória foi enviada para ${response.userEmail}.`,
      });
      setApprovalResult({
        name: selectedRequest.name,
        email: response.userEmail,
      });
      setSelectedRequest(null);
      setDecision(null);
      await reload();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitRejection() {
    if (!selectedRequest || decision !== 'reject') {
      return;
    }

    setIsSubmitting(true);

    try {
      await apiClient.patch(`/access-requests/${selectedRequest.id}/reject`, {});
      showToast({
        tone: 'success',
        title: 'Solicitação recusada',
        description: 'A fila foi atualizada com a recusa.',
      });
      setSelectedRequest(null);
      setDecision(null);
      await reload();
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível concluir a ação',
        description: getUserFacingErrorMessage(caughtError, 'Tente novamente em instantes.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <span className="inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-violet-700">
          Jornada de entrada
        </span>
        <div>
          <h1 className="text-2xl font-bold text-ink">Solicitações de acesso</h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-500">
            Acompanhe quem está chegando ao nucon, aprove com mais contexto e mantenha a fila de entrada organizada, segura e acolhedora.
          </p>
        </div>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-amber-100 bg-amber-50/85">
          <p className="text-sm text-amber-700">Em análise</p>
          <p className="mt-2 text-3xl font-black text-amber-700">{counters.pending}</p>
          <p className="mt-2 text-xs leading-5 text-amber-700/80">
            Pessoas aguardando sua decisão para dar o próximo passo.
          </p>
        </Card>
        <Card className="border-emerald-100 bg-emerald-50/85">
          <p className="text-sm text-emerald-700">Aprovadas</p>
          <p className="mt-2 text-3xl font-black text-emerald-700">{counters.approved}</p>
          <p className="mt-2 text-xs leading-5 text-emerald-700/80">
            Acessos criados com senha provisória enviada por e-mail.
          </p>
        </Card>
        <Card className="border-rose-100 bg-rose-50/85">
          <p className="text-sm text-rose-700">Recusadas</p>
          <p className="mt-2 text-3xl font-black text-rose-700">{counters.rejected}</p>
          <p className="mt-2 text-xs leading-5 text-rose-700/80">
            Solicitações encerradas e fora da fila ativa.
          </p>
        </Card>
      </section>

      <Card className="bg-white/92">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Input
            label="Buscar solicitação"
            placeholder="Procure por nome, CPF ou origem"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED')
              }
            >
              <option value="ALL">Todas</option>
              <option value="PENDING">Em análise</option>
              <option value="APPROVED">Aprovadas</option>
              <option value="REJECTED">Recusadas</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4">
        {requests.map((item) => (
          <Card key={item.id} className="border-white/80 bg-white/92">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-bold text-ink">{item.name}</h2>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.status === 'PENDING'
                        ? 'bg-amber-50 text-amber-700'
                        : item.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {ACCESS_REQUEST_STATUS_LABELS[item.status]}
                  </span>
                </div>

                <p className="text-sm text-slate-500">
                  Pedido enviado em {formatDateTime(item.createdAt)}
                  {item.reviewedAt ? ` • analisado em ${formatDateTime(item.reviewedAt)}` : ''}
                </p>

                <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Contato</p>
                    <p className="mt-2 font-medium text-ink">{formatPhone(item.phone)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">CPF</p>
                    <p className="mt-2 font-medium text-ink">{formatCpf(item.cpf)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Idade</p>
                    <p className="mt-2 font-medium text-ink">
                      {getAgeFromDate(item.birthDate) !== null
                        ? `${getAgeFromDate(item.birthDate)} anos`
                        : 'Não informada'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Faixa de renda</p>
                    <p className="mt-2 font-medium text-ink">
                      {item.incomeRange ? INCOME_RANGE_LABELS[item.incomeRange] : 'Não informada'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 sm:col-span-2 xl:col-span-2">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Como nos conheceu</p>
                    <p className="mt-2 font-medium text-ink">{item.howDidKnow}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 sm:col-span-2 xl:col-span-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Responsável pela análise</p>
                    <p className="mt-2 font-medium text-ink">{item.reviewerName ?? 'Aguardando definição'}</p>
                  </div>
                </div>
              </div>

              {item.status === 'PENDING' ? (
                <div className="flex flex-wrap gap-2 xl:w-[250px] xl:flex-col">
                  <Button
                    className="rounded-2xl bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => {
                      setSelectedRequest(item);
                      setDecision('approve');
                    }}
                  >
                    Aprovar acesso
                  </Button>
                  <Button
                    className="rounded-2xl bg-rose-600 text-white hover:bg-rose-700"
                    onClick={() => {
                      setSelectedRequest(item);
                      setDecision('reject');
                    }}
                  >
                    Recusar solicitação
                  </Button>
                </div>
              ) : item.status === 'APPROVED' ? (
                <div className="rounded-[1.4rem] border border-emerald-100 bg-emerald-50/90 px-4 py-4 text-sm leading-6 text-emerald-800 xl:w-[250px]">
                  Acesso liberado com comunicação enviada ao cliente.
                </div>
              ) : (
                <div className="rounded-[1.4rem] border border-rose-100 bg-rose-50/90 px-4 py-4 text-sm leading-6 text-rose-800 xl:w-[250px]">
                  Solicitação encerrada e mantida fora da fila ativa.
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {!requests.length ? (
        <Card className="bg-white/92">
          <p className="text-sm text-slate-500">
            {data?.data.length
              ? 'Nenhuma solicitação encontrada com os filtros escolhidos.'
              : 'Nenhuma solicitação de acesso por aqui ainda.'}
          </p>
        </Card>
      ) : null}

      <ConfirmationDialog
        confirmLabel="Recusar solicitação"
        description={
          selectedRequest
            ? `Você está prestes a recusar o acesso solicitado por ${selectedRequest.name}.`
            : ''
        }
        isLoading={isSubmitting}
        isOpen={Boolean(selectedRequest && decision === 'reject')}
        title="Recusar solicitação"
        tone="danger"
        onCancel={() => {
          setSelectedRequest(null);
          setDecision(null);
        }}
        onConfirm={() => {
          void submitRejection();
        }}
      />

      <ApproveAccessRequestDialog
        isOpen={Boolean(selectedRequest && decision === 'approve')}
        isSubmitting={isSubmitting}
        request={decision === 'approve' ? selectedRequest : null}
        onClose={() => {
          setSelectedRequest(null);
          setDecision(null);
        }}
        onSubmit={submitApproval}
      />

      {approvalResult ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.18)]">
            <div className="bg-gradient-to-r from-emerald-600 via-brand-600 to-ink px-6 py-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-white/70">
                Aprovação concluída
              </p>
              <h2 className="mt-3 text-3xl font-extrabold">Tudo certo para o cliente entrar.</h2>
              <p className="mt-3 text-sm leading-7 text-white/80">
                O nucon criou o acesso, gerou uma senha provisória segura e já disparou o e-mail com as orientações de entrada.
              </p>
            </div>

            <div className="space-y-5 px-6 py-6">
              <div className="rounded-[1.5rem] border border-emerald-100 bg-emerald-50/85 p-4">
                <p className="text-sm text-emerald-700">Cliente liberado</p>
                <p className="mt-2 text-xl font-bold text-ink">{approvalResult.name}</p>
                <p className="mt-1 text-sm text-slate-600">{approvalResult.email}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-ink">Senha provisória enviada</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    O cliente vai receber a senha inicial por e-mail e será orientado a trocá-la no primeiro acesso.
                  </p>
                </div>
                <div className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-ink">Fila atualizada</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    A solicitação saiu da fila ativa e já está registrada como aprovada.
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={() => setApprovalResult(null)}>Entendi</Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
