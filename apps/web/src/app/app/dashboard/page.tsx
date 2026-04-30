'use client';

import { useMemo, useState } from 'react';
import { Card } from '@acme/ui';
import { MoneyValue } from '@/components/ui/money-value';
import { useAnalyticsOverview } from '@/hooks/use-analytics-overview';
import { useDashboardSummary } from '@/hooks/use-dashboard-summary';
import { formatCurrency, formatPercentage } from '@/lib/financial-ui';
import { formatDateTime } from '@acme/utils';

function formatGrowthRate(value: number) {
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${formatPercentage(value)}`;
}

export default function DashboardPage() {
  const { data, error, isLoading } = useDashboardSummary();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const analytics = useAnalyticsOverview(12, selectedYear);

  const yearPeak = useMemo(
    () =>
      analytics.data?.yearTrend.length
        ? Math.max(...analytics.data.yearTrend.map((item) => Math.max(Math.abs(item.net), item.income, item.expense)))
        : 0,
    [analytics.data?.yearTrend],
  );

  const annualCards = [
    {
      label: 'Resultado do ano',
      value: formatCurrency(analytics.data?.yearlyComparison?.currentNet ?? 0),
      tone:
        (analytics.data?.yearlyComparison?.currentNet ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-700',
      isMoney: true,
    },
    {
      label: `Comparativo com ${analytics.data?.yearlyComparison?.previousYear ?? 'o ano passado'}`,
      value: `${(analytics.data?.yearlyComparison?.netDelta ?? 0) >= 0 ? '+' : ''}${formatCurrency(analytics.data?.yearlyComparison?.netDelta ?? 0)}`,
      tone:
        (analytics.data?.yearlyComparison?.netDelta ?? 0) >= 0 ? 'text-sky-700' : 'text-rose-700',
      isMoney: true,
    },
    {
      label: 'Crescimento anual',
      value: formatGrowthRate(analytics.data?.yearlyComparison?.netGrowthRate ?? 0),
      tone:
        (analytics.data?.yearlyComparison?.netGrowthRate ?? 0) >= 0 ? 'text-sky-700' : 'text-rose-700',
      isMoney: false,
    },
  ];

  return (
    <div className="space-y-6">
      {error ? (
        <Card className="border-amber-200 bg-amber-50">
          <h2 className="text-lg font-bold text-ink">Falha ao carregar o dashboard</h2>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
        </Card>
      ) : null}

      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-ink">Dashboard financeiro</h1>
        <p className="text-sm text-slate-500">
          Resumo de {data?.period?.label ?? 'carregando período atual'} para acompanhar sua vida
          financeira com clareza.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Receitas do mês',
            value: formatCurrency(data?.metrics?.totalIncome ?? 0),
            tone: 'text-emerald-700',
            isMoney: true,
          },
          {
            label: 'Despesas do mês',
            value: formatCurrency(data?.metrics?.totalExpense ?? 0),
            tone: 'text-rose-700',
            isMoney: true,
          },
          {
            label: 'Resultado do mês',
            value: formatCurrency(data?.metrics?.netResult ?? 0),
            tone: (data?.metrics?.netResult ?? 0) >= 0 ? 'text-ink' : 'text-rose-700',
            isMoney: true,
          },
          {
            label: 'Contas ativas',
            value: String(data?.metrics?.activeAccounts ?? 0),
            tone: 'text-ink',
            isMoney: false,
          },
        ].map((metric) => (
          <Card key={metric.label} className="bg-white/85">
            <p className="text-sm text-slate-500">{metric.label}</p>
            {metric.isMoney ? (
              <MoneyValue
                className={`mt-3 block text-3xl font-bold ${metric.tone}`}
                value={isLoading ? '--' : metric.value}
              />
            ) : (
              <p className={`mt-3 text-3xl font-bold ${metric.tone}`}>{isLoading ? '--' : metric.value}</p>
            )}
          </Card>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="bg-white/90">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Como está o seu ano</h2>
              <p className="text-sm text-slate-500">Um gráfico simples e direto para mostrar o resultado do ano escolhido, sem misturar meses futuros.</p>
            </div>
            <label className="flex flex-col gap-2 text-sm font-medium text-slate-600">
              <span className="sr-only">Ano</span>
              <select
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-ink outline-none"
                value={selectedYear}
                onChange={(event) => setSelectedYear(Number(event.target.value))}
              >
                {(analytics.data?.availableYears ?? [currentYear]).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            {analytics.data?.yearTrend.map((item) => {
              const barHeight =
                yearPeak > 0
                  ? Math.max((Math.abs(item.net) / yearPeak) * 110, Math.abs(item.net) > 0 ? 14 : 8)
                  : 8;

              return (
                <div key={item.label} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-3">
                  <div className="flex h-32 items-end justify-center">
                    <div className="flex w-10 items-end justify-center rounded-full bg-slate-100 py-2">
                      <div
                        className={`w-6 rounded-full ${item.net >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                        style={{ height: `${barHeight}px` }}
                      />
                    </div>
                  </div>
                  <p className="mt-3 text-center text-sm font-semibold capitalize text-ink">{item.label}</p>
                  <MoneyValue
                    className={`mt-1 block text-center text-xs font-semibold ${item.net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
                    value={formatCurrency(item.net)}
                  />
                </div>
              );
            })}
          </div>
        </Card>

        <div className="grid gap-4">
          {annualCards.map((card) => (
            <Card key={card.label} className="bg-white/90">
              <p className="text-sm text-slate-500">{card.label}</p>
              {card.isMoney ? (
                <MoneyValue className={`mt-3 block text-3xl font-black ${card.tone}`} value={card.value} />
              ) : (
                <p className={`mt-3 text-3xl font-black ${card.tone}`}>{card.value}</p>
              )}
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white/85">
          <p className="text-sm text-slate-500">Patrimônio atual</p>
          <MoneyValue
            className="mt-3 block text-3xl font-bold text-ink"
            value={formatCurrency(data?.metrics?.totalAssets ?? 0)}
          />
          <p className="mt-2 text-sm text-slate-500">
            {data?.metrics?.assetCount ?? 0} itens patrimoniais ativos
          </p>
        </Card>

        <Card className="bg-white/85">
          <p className="text-sm text-slate-500">Dependentes</p>
          <p className="mt-3 text-3xl font-bold text-ink">{String(data?.metrics?.dependentCount ?? 0)}</p>
          <p className="mt-2 text-sm text-slate-500">
            Pessoas que impactam diretamente seu planejamento
          </p>
        </Card>

        <Card className="bg-white/85">
          <p className="text-sm text-slate-500">Impacto familiar mensal</p>
          <MoneyValue
            className="mt-3 block text-3xl font-bold text-rose-700"
            value={formatCurrency(data?.metrics?.totalFamilyCost ?? 0)}
          />
          <p className="mt-2 text-sm text-slate-500">
            Custos estimados com dependentes e apoio familiar
          </p>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="bg-white/85">
          <div>
            <h2 className="text-lg font-bold text-ink">Últimos lançamentos</h2>
            <p className="text-sm text-slate-500">Movimentações mais recentes que já aconteceram na sua rotina financeira.</p>
          </div>

          <div className="mt-4 space-y-3">
            {data?.recentEntries?.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-100 px-4 py-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-ink">{item.title}</p>
                    <p className="text-sm text-slate-500">
                      {item.category.name} em {item.account.name}
                    </p>
                    <p className="text-sm text-slate-500">{formatDateTime(item.transactionDate)}</p>
                  </div>
                  <MoneyValue
                    className={`text-right text-sm font-bold ${item.direction === 'INCOME' ? 'text-emerald-700' : 'text-rose-700'}`}
                    value={`${item.direction === 'INCOME' ? '+' : '-'}${formatCurrency(item.amount)}`}
                  />
                </div>
              </div>
            ))}

            {!data?.recentEntries?.length ? (
              <p className="text-sm text-slate-500">Nenhum lançamento registrado ainda.</p>
            ) : null}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="bg-white/85">
            <div>
              <h2 className="text-lg font-bold text-ink">Despesas planejadas</h2>
              <p className="text-sm text-slate-500">Total previsto para o período atual e ainda não realizado.</p>
            </div>
            <MoneyValue
              className="mt-4 block text-3xl font-bold text-amber-700"
              value={formatCurrency(data?.metrics?.plannedExpense ?? 0)}
            />
          </Card>

          <Card className="bg-white/85">
            <div>
              <h2 className="text-lg font-bold text-ink">Maiores categorias de despesa</h2>
              <p className="text-sm text-slate-500">Onde o dinheiro mais saiu neste mês.</p>
            </div>

            <div className="mt-4 space-y-3">
              {data?.topExpenseCategories?.map((item) => (
                <div key={item.categoryId} className="rounded-2xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: item.color ?? '#d97706' }}
                      />
                      <p className="font-medium text-ink">{item.categoryName}</p>
                    </div>
                    <MoneyValue className="font-semibold text-rose-700" value={formatCurrency(item.amount)} />
                  </div>
                </div>
              ))}

              {!data?.topExpenseCategories?.length ? (
                <p className="text-sm text-slate-500">Ainda não existem despesas realizadas neste período.</p>
              ) : null}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
