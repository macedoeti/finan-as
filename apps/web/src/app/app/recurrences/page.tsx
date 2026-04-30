'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { FinancialRecurrenceSummary } from '@acme/types';
import { RecurrenceDrawer } from '@/components/financial-recurrences/recurrence-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { MoneyValue } from '@/components/ui/money-value';
import { useFinancialAccounts } from '@/hooks/use-financial-accounts';
import { useFinancialCategories } from '@/hooks/use-financial-categories';
import { useFinancialRecurrences } from '@/hooks/use-financial-recurrences';
import { apiClient } from '@/lib/api-client';
import { describeRecurrence, ENTRY_STATUS_LABELS, formatCurrency, normalizeText, RECURRENCE_END_MODE_LABELS } from '@/lib/financial-ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

export default function RecurrencesPage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useFinancialRecurrences();
  const { data: accounts } = useFinancialAccounts();
  const { data: allCategories } = useFinancialCategories();
  const [selectedRecurrence, setSelectedRecurrence] = useState<FinancialRecurrenceSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [recurrenceToDelete, setRecurrenceToDelete] = useState<FinancialRecurrenceSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const recurrences = useMemo(() => {
    const query = normalizeText(search);
    return (data?.data ?? []).filter((item) => {
      const matchesSearch =
        !query ||
        normalizeText(item.title).includes(query) ||
        normalizeText(item.account.name).includes(query) ||
        normalizeText(item.category.name).includes(query);
      const matchesDirection = directionFilter === 'ALL' || item.direction === directionFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && item.isActive) ||
        (statusFilter === 'INACTIVE' && !item.isActive);
      return matchesSearch && matchesDirection && matchesStatus;
    });
  }, [data?.data, directionFilter, search, statusFilter]);

  async function handleDelete() {
    if (!recurrenceToDelete) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/financial-recurrences/${recurrenceToDelete.id}`);
      showToast({ tone: 'success', title: 'Recorrência removida', description: 'A programação foi removida com sucesso.' });
      setRecurrenceToDelete(null);
      await reload();
    } catch (error) {
      showToast({ tone: 'error', title: 'Não foi possível remover', description: getUserFacingErrorMessage(error, 'Tente novamente em instantes.') });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Recorrências</h1>
          <p className="text-sm text-slate-500">Programe o que se repete na sua vida financeira sem depender de cadastro manual todo período.</p>
        </div>
        <Button onClick={() => { setSelectedRecurrence(null); setIsOpen(true); }}>Nova recorrência</Button>
      </div>

      {error ? <Card className="border-rose-200 bg-rose-50"><p className="text-sm font-medium text-rose-700">{error}</p></Card> : null}

      <Card className="bg-white/90">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
          <Input label="Buscar rotina" placeholder="Procure por nome, conta ou categoria" value={search} onChange={(event) => setSearch(event.target.value)} />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" value={directionFilter} onChange={(event) => setDirectionFilter(event.target.value as 'ALL' | 'INCOME' | 'EXPENSE')}>
              <option value="ALL">Todos</option>
              <option value="INCOME">Receitas</option>
              <option value="EXPENSE">Despesas</option>
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação
            <select className="rounded-xl border border-slate-300 px-3 py-2.5" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}>
              <option value="ALL">Todas</option>
              <option value="ACTIVE">Ativas</option>
              <option value="INACTIVE">Encerradas</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {recurrences.map((item) => (
          <Card key={item.id} className="bg-white/90">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-ink">{item.title}</h2>
                <p className="text-sm text-slate-500">{describeRecurrence(item.intervalValue, item.intervalUnit)}</p>
                <p className="text-sm text-slate-500">{item.account.name} • {item.category.name}</p>
                <p className="text-sm text-slate-500">{RECURRENCE_END_MODE_LABELS[item.endMode]}</p>
                <MoneyValue className="block text-2xl font-bold text-ink" value={formatCurrency(item.amount)} />
                <p className="text-sm text-slate-500">
                  Próximo lançamento: {new Date(item.nextOccurrenceDate).toLocaleDateString('pt-BR')}
                </p>
                <p className="text-sm text-slate-500">Situação padrão: {ENTRY_STATUS_LABELS[item.status]}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {item.isActive ? 'Ativa' : 'Encerrada'}
              </span>
            </div>
            <div className="mt-5 flex gap-2">
              <Button variant="ghost" onClick={() => { setSelectedRecurrence(item); setIsOpen(true); }}>Editar</Button>
              <Button variant="ghost" onClick={() => setRecurrenceToDelete(item)}>Excluir</Button>
            </div>
          </Card>
        ))}
      </div>

      {!recurrences.length ? (
        <Card className="bg-white/90">
          <p className="text-sm text-slate-500">
            {(data?.data.length ?? 0) > 0 ? 'Nenhuma recorrência combina com os filtros escolhidos.' : 'Nenhuma recorrência cadastrada ainda.'}
          </p>
        </Card>
      ) : null}

      <RecurrenceDrawer
        accounts={accounts?.data ?? []}
        categories={allCategories ?? []}
        recurrence={selectedRecurrence}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir recorrência"
        description={recurrenceToDelete ? `Você está prestes a excluir a recorrência "${recurrenceToDelete.title}".` : ''}
        isLoading={isDeleting}
        isOpen={Boolean(recurrenceToDelete)}
        title="Excluir recorrência"
        tone="danger"
        onCancel={() => setRecurrenceToDelete(null)}
        onConfirm={() => { void handleDelete(); }}
      />
    </div>
  );
}
