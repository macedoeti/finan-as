'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { AssetSummary } from '@acme/types';
import { AssetDrawer } from '@/components/assets/asset-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { MoneyValue } from '@/components/ui/money-value';
import { useAssets } from '@/hooks/use-assets';
import { apiClient } from '@/lib/api-client';
import { ASSET_TYPE_LABELS, formatCurrency, normalizeText } from '@/lib/financial-ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

export default function AssetsPage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useAssets();
  const [selectedAsset, setSelectedAsset] = useState<AssetSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | AssetSummary['type']>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [assetToDelete, setAssetToDelete] = useState<AssetSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const allAssets = data?.data ?? [];

  const assets = useMemo(() => {
    const query = normalizeText(search);
    return allAssets.filter((item) => {
      const matchesSearch =
        !query ||
        normalizeText(item.name).includes(query) ||
        normalizeText(item.ownerName ?? '').includes(query);
      const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
      const matchesStatus =
        statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? item.isActive : !item.isActive);
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [allAssets, search, typeFilter, statusFilter]);

  const portfolioMetrics = useMemo(
    () => ({
      totalValue: allAssets
        .filter((item) => item.isActive)
        .reduce((sum, item) => sum + item.currentValue, 0),
      activeCount: allAssets.filter((item) => item.isActive).length,
      inactiveCount: allAssets.filter((item) => !item.isActive).length,
    }),
    [allAssets],
  );

  async function handleDelete() {
    if (!assetToDelete) {
      return;
    }
    setIsDeleting(true);
    try {
      await apiClient.delete(`/assets/${assetToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Patrimônio removido',
        description: 'O item patrimonial foi removido com sucesso.',
      });
      setAssetToDelete(null);
      await reload();
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível remover',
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
          <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">
            Construção patrimonial
          </span>
          <div>
            <h1 className="text-2xl font-bold text-ink">Patrimônio</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Acompanhe bens, reservas, imóveis, veículos e outros pilares da sua construção patrimonial com uma leitura mais clara do que está ganhando forma.
            </p>
          </div>
        </div>
        <Button
          className="rounded-2xl"
          onClick={() => {
            setSelectedAsset(null);
            setIsOpen(true);
          }}
        >
          Novo patrimônio
        </Button>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-amber-100 bg-amber-50/85">
          <p className="text-sm text-amber-700">Patrimônio consolidado</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-amber-700" value={formatCurrency(portfolioMetrics.totalValue)} />
        </Card>
        <Card className="border-white/80 bg-white/92">
          <p className="text-sm text-slate-500">Itens ativos</p>
          <p className="mt-2 text-3xl font-black text-ink">{portfolioMetrics.activeCount}</p>
        </Card>
        <Card className="border-slate-200 bg-slate-50/90">
          <p className="text-sm text-slate-500">Itens arquivados</p>
          <p className="mt-2 text-3xl font-black text-slate-600">{portfolioMetrics.inactiveCount}</p>
        </Card>
      </section>

      <Card className="bg-white/92">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_220px]">
          <Input
            label="Buscar patrimônio"
            placeholder="Procure por nome ou titular"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as 'ALL' | AssetSummary['type'])}
            >
              <option value="ALL">Todos</option>
              {Object.entries(ASSET_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
            >
              <option value="ALL">Todas</option>
              <option value="ACTIVE">Ativos</option>
              <option value="INACTIVE">Inativos</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {assets.map((asset) => (
          <Card key={asset.id} className="border-white/80 bg-white/92">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-ink">{asset.name}</h2>
                <p className="text-sm text-slate-500">{ASSET_TYPE_LABELS[asset.type]}</p>
                <p className="text-sm text-slate-500">
                  {asset.ownerName ?? 'Titular não informado'}
                </p>
                <MoneyValue className="block text-2xl font-bold text-ink" value={formatCurrency(asset.currentValue)} />
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  asset.isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {asset.isActive ? 'Ativo' : 'Inativo'}
              </span>
            </div>
            <div className="mt-5 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedAsset(asset);
                  setIsOpen(true);
                }}
              >
                Editar
              </Button>
              <Button variant="ghost" onClick={() => setAssetToDelete(asset)}>
                Excluir
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {!assets.length ? (
        <Card className="bg-white/92">
          <p className="text-sm text-slate-500">
            {allAssets.length
              ? 'Nenhum item patrimonial combina com os filtros escolhidos.'
              : 'Nenhum patrimônio cadastrado ainda.'}
          </p>
        </Card>
      ) : null}

      <AssetDrawer
        asset={selectedAsset}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir patrimônio"
        description={assetToDelete ? `Você está prestes a excluir "${assetToDelete.name}".` : ''}
        isLoading={isDeleting}
        isOpen={Boolean(assetToDelete)}
        title="Excluir patrimônio"
        tone="danger"
        onCancel={() => setAssetToDelete(null)}
        onConfirm={() => {
          void handleDelete();
        }}
      />
    </div>
  );
}
