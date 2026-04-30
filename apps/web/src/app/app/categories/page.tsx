'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { FinancialCategorySummary } from '@acme/types';
import { CategoryDrawer } from '@/components/financial-categories/category-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useFinancialCategories } from '@/hooks/use-financial-categories';
import { apiClient } from '@/lib/api-client';
import { CATEGORY_TYPE_LABELS, normalizeText } from '@/lib/financial-ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

export default function CategoriesPage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useFinancialCategories();
  const [selectedCategory, setSelectedCategory] = useState<FinancialCategorySummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | FinancialCategorySummary['type']>('ALL');
  const [originFilter, setOriginFilter] = useState<'ALL' | 'SYSTEM' | 'CUSTOM'>('ALL');
  const [categoryToDelete, setCategoryToDelete] = useState<FinancialCategorySummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const allCategories = data ?? [];

  const filteredCategories = useMemo(() => {
    const query = normalizeText(search);

    return allCategories.filter((category) => {
      const matchesSearch = !query || normalizeText(category.name).includes(query);
      const matchesType = typeFilter === 'ALL' || category.type === typeFilter;
      const matchesOrigin =
        originFilter === 'ALL' ||
        (originFilter === 'SYSTEM' && category.isSystem) ||
        (originFilter === 'CUSTOM' && !category.isSystem);

      return matchesSearch && matchesType && matchesOrigin;
    });
  }, [allCategories, originFilter, search, typeFilter]);

  const categoryMetrics = useMemo(
    () => ({
      total: allCategories.length,
      custom: allCategories.filter((category) => !category.isSystem).length,
      system: allCategories.filter((category) => category.isSystem).length,
    }),
    [allCategories],
  );

  async function handleDeleteCategory() {
    if (!categoryToDelete) {
      return;
    }

    setIsDeleting(true);

    try {
      await apiClient.delete(`/financial-categories/${categoryToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Categoria excluída',
        description: 'A categoria foi removida com sucesso.',
      });
      setCategoryToDelete(null);
      await reload();
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível excluir a categoria',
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
          <span className="inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-violet-700">
            Estrutura de leitura
          </span>
          <div>
            <h1 className="text-2xl font-bold text-ink">Categorias</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Organize receitas e despesas em grupos simples para que o nucon consiga traduzir sua vida financeira com mais contexto e clareza.
            </p>
          </div>
        </div>
        <Button
          className="rounded-2xl"
          onClick={() => {
            setSelectedCategory(null);
            setIsOpen(true);
          }}
        >
          Nova categoria
        </Button>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-white/80 bg-white/92">
          <p className="text-sm text-slate-500">Categorias ativas</p>
          <p className="mt-2 text-3xl font-black text-ink">{categoryMetrics.total}</p>
        </Card>
        <Card className="border-brand-100 bg-brand-50/70">
          <p className="text-sm text-brand-700">Criadas por você</p>
          <p className="mt-2 text-3xl font-black text-brand-700">{categoryMetrics.custom}</p>
        </Card>
        <Card className="border-slate-200 bg-slate-50/90">
          <p className="text-sm text-slate-500">Padrão do sistema</p>
          <p className="mt-2 text-3xl font-black text-slate-600">{categoryMetrics.system}</p>
        </Card>
      </section>

      <Card className="bg-white/92">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_220px]">
          <Input
            label="Buscar categoria"
            placeholder="Procure pelo nome da categoria"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Tipo
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value as 'ALL' | FinancialCategorySummary['type'])
              }
            >
              <option value="ALL">Todos</option>
              <option value="INCOME">Receitas</option>
              <option value="EXPENSE">Despesas</option>
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Origem
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={originFilter}
              onChange={(event) =>
                setOriginFilter(event.target.value as 'ALL' | 'SYSTEM' | 'CUSTOM')
              }
            >
              <option value="ALL">Todas</option>
              <option value="SYSTEM">Padrão do sistema</option>
              <option value="CUSTOM">Criadas por mim</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {filteredCategories.map((category) => (
          <Card key={category.id} className="border-white/80 bg-white/92">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: category.color ?? '#127b4a' }}
                  />
                  <h2 className="text-lg font-bold text-ink">{category.name}</h2>
                </div>
                <p className="text-sm text-slate-500">{CATEGORY_TYPE_LABELS[category.type]}</p>
                <p className="text-sm text-slate-500">
                  {category.isSystem ? 'Categoria padrão do sistema' : 'Categoria criada por você'}
                </p>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  category.isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {category.isActive ? 'Ativa' : 'Inativa'}
              </span>
            </div>

            <div className="mt-5 flex gap-2">
              {!category.isSystem ? (
                <>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSelectedCategory(category);
                      setIsOpen(true);
                    }}
                  >
                    Editar
                  </Button>
                  <Button variant="ghost" onClick={() => setCategoryToDelete(category)}>
                    Excluir
                  </Button>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  Essa categoria padrão não pode ser excluída.
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>

      {!filteredCategories.length ? (
        <Card className="bg-white/92">
          <p className="text-sm text-slate-500">
            {allCategories.length
              ? 'Nenhuma categoria encontrada com os filtros escolhidos.'
              : 'Nenhuma categoria disponível.'}
          </p>
        </Card>
      ) : null}

      <CategoryDrawer
        category={selectedCategory}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir categoria"
        description={
          categoryToDelete
            ? `Você está prestes a excluir a categoria "${categoryToDelete.name}". Essa ação não poderá ser desfeita.`
            : ''
        }
        isLoading={isDeleting}
        isOpen={Boolean(categoryToDelete)}
        title="Excluir categoria"
        tone="danger"
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={() => {
          void handleDeleteCategory();
        }}
      />
    </div>
  );
}
