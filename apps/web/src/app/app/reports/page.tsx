'use client';

import { Card } from '@acme/ui';
import { MoneyValue } from '@/components/ui/money-value';
import { useAssets } from '@/hooks/use-assets';
import { useDashboardSummary } from '@/hooks/use-dashboard-summary';
import { useFamilyMembers } from '@/hooks/use-family-members';
import { formatCurrency } from '@/lib/financial-ui';

export default function ReportsPage() {
  const { data: dashboard, error } = useDashboardSummary();
  const { data: assets } = useAssets();
  const { data: family } = useFamilyMembers();

  const totalAssets = (assets?.data ?? []).reduce((sum, item) => sum + item.currentValue, 0);
  const activeAssets = (assets?.data ?? []).filter((item) => item.isActive).length;
  const totalExpenses = dashboard?.metrics.totalExpense ?? 0;
  const totalIncome = dashboard?.metrics.totalIncome ?? 0;
  const netResult = dashboard?.metrics.netResult ?? 0;
  const plannedExpense = dashboard?.metrics.plannedExpense ?? 0;
  const familyCost = (family?.data ?? []).reduce(
    (sum, item) => sum + (item.estimatedMonthlyCost ?? 0) + (item.pensionAmount ?? 0),
    0,
  );

  const healthMessage =
    netResult > 0
      ? 'O mês está fechando com respiro positivo. Há espaço para proteger metas e fortalecer o patrimônio.'
      : netResult < 0
        ? 'O mês pede atenção. Vale revisar saídas e prioridades para retomar equilíbrio com mais tranquilidade.'
        : 'O mês está empatado. Pequenos ajustes já podem abrir margem para sobrar mais no fim do período.';

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-[linear-gradient(135deg,#14213d_0%,#1f325b_52%,#127b4a_100%)] px-6 py-7 text-white shadow-[0_24px_80px_rgba(15,23,42,0.16)]">
        <div className="space-y-3">
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-white/75">
            Leitura executiva
          </span>
          <div>
            <h1 className="text-2xl font-bold">Relatórios</h1>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-white/78">
              Uma leitura mais humana do seu momento financeiro, reunindo o que entrou, o que saiu, o peso da família e a construção do seu patrimônio no mesmo lugar.
            </p>
          </div>
        </div>
      </section>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-emerald-100 bg-emerald-50/85">
          <p className="text-sm text-emerald-700">Receitas do período</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-emerald-700" value={formatCurrency(totalIncome)} />
        </Card>
        <Card className="border-rose-100 bg-rose-50/85">
          <p className="text-sm text-rose-700">Despesas do período</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-rose-700" value={formatCurrency(totalExpenses)} />
        </Card>
        <Card className="border-white/80 bg-white/92">
          <p className="text-sm text-slate-500">Resultado mensal</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-ink" value={formatCurrency(netResult)} />
        </Card>
        <Card className="border-amber-100 bg-amber-50/85">
          <p className="text-sm text-amber-700">Patrimônio consolidado</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-amber-700" value={formatCurrency(totalAssets)} />
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="border-white/80 bg-white/92">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-ink">Pulso do mês</h2>
            <p className="text-sm leading-6 text-slate-500">{healthMessage}</p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
              <p className="text-sm text-slate-500">Entradas</p>
              <MoneyValue className="mt-2 block text-2xl font-bold text-emerald-700" value={formatCurrency(totalIncome)} />
            </div>
            <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
              <p className="text-sm text-slate-500">Saídas</p>
              <MoneyValue className="mt-2 block text-2xl font-bold text-rose-700" value={formatCurrency(totalExpenses)} />
            </div>
            <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
              <p className="text-sm text-slate-500">Previstos</p>
              <MoneyValue className="mt-2 block text-2xl font-bold text-ink" value={formatCurrency(plannedExpense)} />
            </div>
          </div>

          <div className="mt-5 rounded-[1.5rem] border border-slate-100 bg-[linear-gradient(135deg,rgba(18,123,74,0.08),rgba(20,33,61,0.04))] p-5">
            <p className="text-sm font-semibold text-ink">Leitura rápida</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              O nucon já entrega a base do seu DRE pessoal: quanto entrou, quanto saiu e qual foi o resultado líquido do período. A partir daqui, a leitura patrimonial e familiar complementa o contexto real da sua vida financeira.
            </p>
          </div>
        </Card>

        <div className="grid gap-4">
          <Card className="border-white/80 bg-white/92">
            <h2 className="text-lg font-bold text-ink">Família e dependentes</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Veja o impacto financeiro estimado das pessoas que fazem parte da sua rotina.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Custo familiar mensal</p>
                <MoneyValue className="mt-2 block text-2xl font-bold text-rose-700" value={formatCurrency(familyCost)} />
              </div>
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Pessoas cadastradas</p>
                <p className="mt-2 text-2xl font-bold text-ink">{family?.data.length ?? 0}</p>
              </div>
            </div>
          </Card>

          <Card className="border-white/80 bg-white/92">
            <h2 className="text-lg font-bold text-ink">Patrimônio em construção</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enxergue a reserva de valor que você está acumulando ao longo do tempo.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Valor total atual</p>
                <MoneyValue className="mt-2 block text-2xl font-bold text-amber-700" value={formatCurrency(totalAssets)} />
              </div>
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Itens ativos</p>
                <p className="mt-2 text-2xl font-bold text-ink">{activeAssets}</p>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
