'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { FinancialAccountSummary } from '@acme/types';
import { AccountDrawer } from '@/components/financial-accounts/account-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { MoneyValue } from '@/components/ui/money-value';
import { useFinancialAccounts } from '@/hooks/use-financial-accounts';
import { apiClient } from '@/lib/api-client';
import { ACCOUNT_TYPE_LABELS, formatCurrency, normalizeText } from '@/lib/financial-ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

export default function AccountsPage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useFinancialAccounts();
  const [selectedAccount, setSelectedAccount] = useState<FinancialAccountSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [accountToDelete, setAccountToDelete] = useState<FinancialAccountSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const allAccounts = data?.data ?? [];

  const filteredAccounts = useMemo(() => {
    const query = normalizeText(search);

    return allAccounts.filter((account) => {
      const matchesSearch =
        !query ||
        normalizeText(account.name).includes(query) ||
        normalizeText(account.institution ?? '').includes(query);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && account.isActive) ||
        (statusFilter === 'INACTIVE' && !account.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [allAccounts, search, statusFilter]);

  const accountMetrics = useMemo(
    () => ({
      total: allAccounts.length,
      active: allAccounts.filter((account) => account.isActive).length,
      reserve: allAccounts
        .filter((account) => account.isActive)
        .reduce((sum, account) => sum + account.initialBalance, 0),
    }),
    [allAccounts],
  );

  async function handleDeleteAccount() {
    if (!accountToDelete) {
      return;
    }

    setIsDeleting(true);

    try {
      await apiClient.delete(`/financial-accounts/${accountToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Conta excluída',
        description: 'A conta foi removida com sucesso.',
      });
      setAccountToDelete(null);
      await reload();
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível excluir a conta',
        description: getUserFacingErrorMessage(caughtError, 'Tente novamente em instantes.'),
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Organização do dinheiro
          </span>
          <div>
            <h1 className="text-2xl font-bold text-ink">Contas</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Reúna os lugares onde seu dinheiro vive hoje para acompanhar saldo inicial, instituições e estrutura financeira com mais clareza.
            </p>
          </div>
        </div>
        <Button
          className="rounded-2xl"
          onClick={() => {
            setSelectedAccount(null);
            setIsOpen(true);
          }}
        >
          Nova conta
        </Button>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-white/80 bg-white/92">
          <p className="text-sm text-slate-500">Contas cadastradas</p>
          <p className="mt-2 text-3xl font-black text-ink">{accountMetrics.total}</p>
        </Card>
        <Card className="border-emerald-100 bg-emerald-50/85">
          <p className="text-sm text-emerald-700">Contas ativas</p>
          <p className="mt-2 text-3xl font-black text-emerald-700">{accountMetrics.active}</p>
        </Card>
        <Card className="border-sky-100 bg-sky-50/85">
          <p className="text-sm text-sky-700">Reserva inicial organizada</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-sky-700" value={formatCurrency(accountMetrics.reserve)} />
        </Card>
      </section>

      <Card className="bg-white/92">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Input
            label="Buscar conta"
            placeholder="Procure por nome da conta ou instituição"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
              }
            >
              <option value="ALL">Todas</option>
              <option value="ACTIVE">Somente ativas</option>
              <option value="INACTIVE">Somente inativas</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {filteredAccounts.map((account) => (
          <Card key={account.id} className="border-white/80 bg-white/92">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: account.color ?? '#127b4a' }}
                  />
                  <h2 className="text-lg font-bold text-ink">{account.name}</h2>
                </div>
                <p className="text-sm text-slate-500">{ACCOUNT_TYPE_LABELS[account.type]}</p>
                <p className="text-sm text-slate-500">
                  {account.institution ?? 'Sem instituição informada'}
                </p>
                <MoneyValue className="block text-2xl font-bold text-ink" value={formatCurrency(account.initialBalance)} />
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  account.isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {account.isActive ? 'Ativa' : 'Inativa'}
              </span>
            </div>

            <div className="mt-5 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedAccount(account);
                  setIsOpen(true);
                }}
              >
                Editar
              </Button>
              <Button variant="ghost" onClick={() => setAccountToDelete(account)}>
                Excluir
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {!filteredAccounts.length ? (
        <Card className="bg-white/92">
          <p className="text-sm text-slate-500">
            {allAccounts.length
              ? 'Nenhuma conta encontrada com os filtros escolhidos.'
              : 'Nenhuma conta cadastrada ainda.'}
          </p>
        </Card>
      ) : null}

      <AccountDrawer
        account={selectedAccount}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir conta"
        description={
          accountToDelete
            ? `Você está prestes a excluir a conta "${accountToDelete.name}". Essa ação não poderá ser desfeita.`
            : ''
        }
        isLoading={isDeleting}
        isOpen={Boolean(accountToDelete)}
        title="Excluir conta"
        tone="danger"
        onCancel={() => setAccountToDelete(null)}
        onConfirm={() => {
          void handleDeleteAccount();
        }}
      />
    </div>
  );
}
