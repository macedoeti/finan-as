'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import { formatDateTime } from '@acme/utils';
import type { FinancialEntrySummary } from '@acme/types';
import { FinancialEntryDrawer } from '@/components/financial-entries/financial-entry-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { MoneyValue } from '@/components/ui/money-value';
import { useFinancialAccounts } from '@/hooks/use-financial-accounts';
import { useFinancialCategories } from '@/hooks/use-financial-categories';
import { useFinancialEntries } from '@/hooks/use-financial-entries';
import { apiClient } from '@/lib/api-client';
import { ENTRY_STATUS_LABELS, formatCurrency, normalizeText } from '@/lib/financial-ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

export default function IncomePage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useFinancialEntries('INCOME');
  const { data: accounts } = useFinancialAccounts();
  const { data: categories } = useFinancialCategories('INCOME');
  const [selectedEntry, setSelectedEntry] = useState<FinancialEntrySummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FinancialEntrySummary['status']>('ALL');
  const [accountFilter, setAccountFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [entryToDelete, setEntryToDelete] = useState<FinancialEntrySummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredEntries = useMemo(() => {
    const query = normalizeText(search);

    return (data?.data ?? []).filter((entry) => {
      const matchesSearch =
        !query ||
        normalizeText(entry.title).includes(query) ||
        normalizeText(entry.category.name).includes(query) ||
        normalizeText(entry.account.name).includes(query);

      const matchesStatus = statusFilter === 'ALL' || entry.status === statusFilter;
      const matchesAccount = accountFilter === 'ALL' || entry.account.id === accountFilter;
      const matchesCategory = categoryFilter === 'ALL' || entry.category.id === categoryFilter;

      return matchesSearch && matchesStatus && matchesAccount && matchesCategory;
    });
  }, [accountFilter, categoryFilter, data?.data, search, statusFilter]);

  const total = useMemo(
    () => filteredEntries.reduce((sum, item) => sum + item.amount, 0),
    [filteredEntries],
  );
  const titleSuggestions = useMemo(
    () =>
      Array.from(new Set((data?.data ?? []).map((entry) => entry.title.trim()).filter(Boolean))).sort(
        (left, right) => left.localeCompare(right, 'pt-BR'),
      ),
    [data?.data],
  );

  async function handleDeleteEntry() {
    if (!entryToDelete) {
      return;
    }

    setIsDeleting(true);

    try {
      await apiClient.delete(`/financial-entries/${entryToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Receita excluída',
        description: 'A receita foi removida com sucesso.',
      });
      setEntryToDelete(null);
      await reload();
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Não foi possível excluir a receita',
        description: getUserFacingErrorMessage(error, 'Tente novamente em instantes.'),
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Receitas</h1>
          <p className="text-sm text-slate-500">
            Registre todas as entradas para acompanhar sua renda no período.
          </p>
        </div>
        <Button
          onClick={() => {
            setSelectedEntry(null);
            setIsOpen(true);
          }}
        >
          Nova receita
        </Button>
      </div>

      <Card className="bg-white/85">
        <p className="text-sm text-slate-500">Total exibido</p>
        <MoneyValue className="mt-2 block text-3xl font-bold text-ink" value={formatCurrency(total)} />
      </Card>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <Card className="bg-white/85">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Input
            label="Buscar receita"
            placeholder="Procure por título, conta ou categoria"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'ALL' | FinancialEntrySummary['status'])
              }
            >
              <option value="ALL">Todas</option>
              <option value="PLANNED">Previstas</option>
              <option value="REALIZED">Realizadas</option>
              <option value="CANCELED">Canceladas</option>
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Conta
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={accountFilter}
              onChange={(event) => setAccountFilter(event.target.value)}
            >
              <option value="ALL">Todas</option>
              {(accounts?.data ?? []).map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Categoria
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="ALL">Todas</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <Card className="overflow-hidden bg-white/85 p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Lançamento</th>
                <th className="px-4 py-3 font-medium">Categoria</th>
                <th className="px-4 py-3 font-medium">Conta</th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Situação</th>
                <th className="px-4 py-3 font-medium">Valor</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry) => (
                <tr key={entry.id} className="border-t border-slate-100">
                  <td className="px-4 py-4 font-semibold text-ink">{entry.title}</td>
                  <td className="px-4 py-4 text-slate-600">{entry.category.name}</td>
                  <td className="px-4 py-4 text-slate-600">{entry.account.name}</td>
                  <td className="px-4 py-4 text-slate-600">
                    {formatDateTime(entry.transactionDate)}
                  </td>
                  <td className="px-4 py-4 text-slate-600">{ENTRY_STATUS_LABELS[entry.status]}</td>
                  <td className="px-4 py-4 font-semibold text-emerald-700">
                    <MoneyValue value={formatCurrency(entry.amount)} />
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setSelectedEntry(entry);
                          setIsOpen(true);
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setEntryToDelete(entry)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!filteredEntries.length ? (
          <div className="px-4 py-6 text-sm text-slate-500">
            {data?.data.length
              ? 'Nenhuma receita encontrada com os filtros escolhidos.'
              : 'Nenhuma receita cadastrada ainda.'}
          </div>
        ) : null}
      </Card>

      <FinancialEntryDrawer
        accounts={accounts?.data ?? []}
        categories={categories ?? []}
        direction="INCOME"
        entry={selectedEntry}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        titleSuggestions={titleSuggestions}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir receita"
        description={
          entryToDelete
            ? `Você está prestes a excluir a receita "${entryToDelete.title}". Essa ação não poderá ser desfeita.`
            : ''
        }
        isLoading={isDeleting}
        isOpen={Boolean(entryToDelete)}
        title="Excluir receita"
        tone="danger"
        onCancel={() => setEntryToDelete(null)}
        onConfirm={() => {
          void handleDeleteEntry();
        }}
      />
    </div>
  );
}
