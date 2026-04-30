'use client';

import { useMemo, useState } from 'react';
import { Card } from '@acme/ui';
import { MoneyValue } from '@/components/ui/money-value';
import { useAnalyticsOverview } from '@/hooks/use-analytics-overview';
import { formatCurrency, formatDate, formatPercentage } from '@/lib/financial-ui';

const PERIOD_OPTIONS = [
  { value: 3, label: 'Últimos 3 meses' },
  { value: 6, label: 'Últimos 6 meses' },
  { value: 12, label: 'Últimos 12 meses' },
] as const;

function splitCurrencyParts(value: string) {
  if (!value.startsWith('R$')) {
    return { symbol: '', amount: value };
  }

  const amount = value.replace(/^R\$\s*/, '');
  return { symbol: 'R$', amount };
}

function formatGrowthRate(value: number) {
  if (!Number.isFinite(value)) {
    return '0,0%';
  }

  const prefix = value > 0 ? '+' : '';
  return `${prefix}${formatPercentage(value)}`;
}

export default function AnalyticsPage() {
  const [months, setMonths] = useState<3 | 6 | 12>(12);
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const { data, error, isLoading } = useAnalyticsOverview(months, selectedYear);

  const periodPeak = useMemo(
    () =>
      data?.monthlyTrend?.length
        ? Math.max(...data.monthlyTrend.map((item) => Math.max(item.income, item.expense, Math.abs(item.net))))
        : 0,
    [data?.monthlyTrend],
  );

  const yearPeak = useMemo(
    () =>
      data?.yearTrend?.length
        ? Math.max(...data.yearTrend.map((item) => Math.max(item.income, item.expense, Math.abs(item.net))))
        : 0,
    [data?.yearTrend],
  );

  const historicalPeak = useMemo(
    () =>
      data?.historicalYears?.length
        ? Math.max(...data.historicalYears.map((item) => Math.max(item.income, item.expense, Math.abs(item.net))))
        : 0,
    [data?.historicalYears],
  );

  const strongestMonth = useMemo(() => {
    if (!data?.monthlyTrend?.length) {
      return null;
    }

    return data.monthlyTrend
      .slice(1)
      .reduce((best, item) => (item.net > best.net ? item : best), data.monthlyTrend[0]!);
  }, [data?.monthlyTrend]);

  const bestYear = useMemo(() => {
    if (!data?.historicalYears?.length) {
      return null;
    }

    return data.historicalYears
      .slice(1)
      .reduce((best, item) => (item.net > best.net ? item : best), data.historicalYears[0]!);
  }, [data?.historicalYears]);

  const comparisonDelta = (data?.headline?.currentNet ?? 0) - (data?.comparison?.averageMonthlyNet ?? 0);
  const annualNet = data?.yearlyComparison?.currentNet ?? 0;
  const annualDelta = data?.yearlyComparison?.netDelta ?? 0;
  const annualGrowthRate = data?.yearlyComparison?.netGrowthRate ?? 0;

  const headlineCards = [
    {
      label: 'Receitas médias do período',
      value: formatCurrency(data?.headline?.currentIncome ?? 0),
      tone: 'text-emerald-700',
    },
    {
      label: 'Despesas médias do período',
      value: formatCurrency(data?.headline?.currentExpense ?? 0),
      tone: 'text-rose-700',
    },
    {
      label: 'Resultado atual',
      value: formatCurrency(data?.headline?.currentNet ?? 0),
      tone: (data?.headline?.currentNet ?? 0) >= 0 ? 'text-ink' : 'text-rose-700',
    },
    {
      label: 'Taxa de respiro',
      value: formatPercentage(data?.headline?.savingsRate ?? 0),
      tone: 'text-sky-700',
      isPercent: true,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-[linear-gradient(135deg,#14213d_0%,#1d3557_52%,#127b4a_100%)] px-6 py-7 text-white shadow-[0_24px_80px_rgba(15,23,42,0.16)]">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="space-y-3">
            <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-white/75">
              BI e inteligência financeira
            </span>
            <div>
              <h1 className="text-2xl font-bold">BI e analytics</h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-white/78">
                Aqui o nucon mostra o que realmente importa: resultado do ano, comparação com o
                ano passado, ritmo de crescimento e sinais claros para você decidir melhor.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-medium text-white/85">
              Janela de análise
              <select
                className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white outline-none backdrop-blur"
                value={months}
                onChange={(event) => setMonths(Number(event.target.value) as 3 | 6 | 12)}
              >
                {PERIOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="text-slate-900">
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium text-white/85">
              Ano da leitura
              <select
                className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white outline-none backdrop-blur"
                value={selectedYear}
                onChange={(event) => setSelectedYear(Number(event.target.value))}
              >
                {(data?.availableYears ?? [currentYear]).map((year) => (
                  <option key={year} value={year} className="text-slate-900">
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <h2 className="text-lg font-bold text-ink">Não foi possível carregar o BI</h2>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {headlineCards.map((item) => (
          <Card key={item.label} className="overflow-hidden border-white/80 bg-white/92 px-5 py-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
              {item.label}
            </p>
            {item.isPercent ? (
              <p className={`mt-5 text-[clamp(1.7rem,2.1vw,2.55rem)] font-black leading-none tracking-tight ${item.tone}`}>
                {isLoading ? '--' : item.value}
              </p>
            ) : (
              <div className={`mt-4 flex min-w-0 items-end gap-2 ${item.tone}`}>
                <span className="shrink-0 text-[clamp(1rem,1.1vw,1.25rem)] font-black leading-none">
                  {splitCurrencyParts(item.value).symbol}
                </span>
                <MoneyValue
                  className="min-w-0 text-[clamp(1.7rem,2vw,2.4rem)] font-black leading-none tracking-tight"
                  value={isLoading ? '--' : splitCurrencyParts(item.value).amount}
                  maskedValue="•••••"
                />
              </div>
            )}
          </Card>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Seu ano em uma leitura clara</h2>
              <p className="text-sm text-slate-500">
                O que o ano atual já construiu, o quanto ele supera o anterior e se sua curva está
                crescendo ou pedindo ajuste.
              </p>
            </div>
            <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
              {data?.yearlyComparison?.currentYear ?? new Date().getFullYear()}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 overflow-hidden rounded-[1.5rem] border border-emerald-100 bg-[linear-gradient(180deg,rgba(16,185,129,0.06),rgba(255,255,255,0.92))] p-5 sm:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Resultado do ano</p>
              <div className={`mt-4 flex min-w-0 items-end gap-2 ${annualNet >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                <span className="shrink-0 text-[clamp(1rem,1.1vw,1.25rem)] font-black leading-none">R$</span>
                <MoneyValue
                  className="min-w-0 text-[clamp(1.75rem,2.2vw,2.35rem)] font-black leading-none tracking-tight"
                  value={splitCurrencyParts(formatCurrency(annualNet)).amount}
                  maskedValue="•••••"
                />
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                O saldo real que o ano escolhido está entregando até aqui.
              </p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-[1.5rem] border border-slate-100 bg-slate-50/90 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Comparativo com {data?.yearlyComparison?.previousYear ?? '--'}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Resultado acima ou abaixo do ano anterior
              </p>
              <div className={`mt-4 flex min-w-0 items-end gap-2 ${annualDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                <span className="shrink-0 text-[clamp(0.95rem,1vw,1.1rem)] font-black leading-none">
                  {annualDelta >= 0 ? '+R$' : '-R$'}
                </span>
                <MoneyValue
                  className="min-w-0 text-[clamp(1.15rem,1.25vw,1.45rem)] font-black leading-none tracking-tight"
                  value={splitCurrencyParts(formatCurrency(Math.abs(annualDelta))).amount}
                  maskedValue="•••••"
                />
              </div>
              <p className="mt-4 text-sm leading-7 text-slate-500">
                Mostra se sua vida financeira está melhorando ou perdendo força.
              </p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-[1.5rem] border border-slate-100 bg-slate-50/90 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Evolução de crescimento</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                Ritmo percentual do ano
              </p>
              <p className={`mt-4 whitespace-nowrap text-[clamp(1.35rem,1.45vw,1.6rem)] font-black leading-none tracking-tight ${annualGrowthRate >= 0 ? 'text-sky-700' : 'text-rose-700'}`}>
                {formatGrowthRate(annualGrowthRate)}
              </p>
              <p className="mt-4 text-sm leading-7 text-slate-500">
                Ajuda a entender se sua curva está acelerando ou pedindo ajuste.
              </p>
            </div>
          </div>
        </Card>

        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <h2 className="text-lg font-bold text-ink">Seu norte agora</h2>
          <div className="mt-4 grid gap-3">
            <div className="rounded-[1.5rem] border border-slate-100 bg-slate-50/90 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Melhor mês recente</p>
              <p className="mt-3 text-2xl font-black capitalize text-ink">{strongestMonth?.label ?? '--'}</p>
              <MoneyValue
                className="mt-3 block text-xl font-black text-emerald-700"
                value={strongestMonth ? formatCurrency(strongestMonth.net) : '--'}
              />
            </div>
            <div className="rounded-[1.5rem] border border-slate-100 bg-slate-50/90 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Melhor ano da série</p>
              <p className="mt-3 text-2xl font-black text-ink">{bestYear?.year ?? '--'}</p>
              <MoneyValue
                className="mt-3 block text-xl font-black text-ink"
                value={bestYear ? formatCurrency(bestYear.net) : '--'}
              />
            </div>
            <div className="rounded-[1.5rem] border border-slate-100 bg-[linear-gradient(135deg,rgba(20,33,61,0.04),rgba(18,123,74,0.06))] p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Leitura do momento</p>
              <p className="mt-3 text-base font-bold leading-7 text-ink">
                {annualNet >= 0
                  ? 'Seu ano está no positivo e pode ganhar ainda mais ritmo.'
                  : 'Seu ano pede correção de rota para recuperar o equilíbrio.'}
              </p>
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Seu ano mês a mês</h2>
              <p className="text-sm text-slate-500">
                Um gráfico simples para entender como cada mês contribuiu para o resultado do ano escolhido.
              </p>
            </div>
            <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
              {data?.period?.selectedYear ?? selectedYear}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            {data?.yearTrend.map((item) => {
              const barHeight =
                yearPeak > 0 ? Math.max((Math.abs(item.net) / yearPeak) * 110, Math.abs(item.net) > 0 ? 12 : 8) : 8;

              return (
                <div key={item.label} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-3">
                  <div className="flex h-32 items-end justify-center">
                    <div className="flex w-10 items-end justify-center rounded-full bg-slate-100/90 py-2">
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

        <Card className="border-white/80 bg-white/92">
          <h2 className="text-lg font-bold text-ink">Comparativo ano contra ano</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Veja como sua vida financeira vem reagindo nos últimos anos.
          </p>
          <div className="mt-5 space-y-3">
            {data?.historicalYears.map((item) => {
              const width =
                historicalPeak > 0 ? Math.max((Math.abs(item.net) / historicalPeak) * 100, Math.abs(item.net) > 0 ? 10 : 4) : 4;

              return (
                <div key={item.year} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-semibold text-ink">{item.year}</p>
                    <MoneyValue
                      className={`font-bold ${item.net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
                      value={formatCurrency(item.net)}
                    />
                  </div>
                  <div className="mt-3 h-2.5 rounded-full bg-slate-100">
                    <div
                      className={`h-2.5 rounded-full ${item.net >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-white/80 bg-white/92">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Ritmo financeiro do período</h2>
              <p className="text-sm text-slate-500">
                Compare entradas, saídas e resultado ao longo da janela escolhida.
              </p>
            </div>
            <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
              {data?.period?.months ?? months} meses
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {data?.monthlyTrend.map((item) => {
              const incomeWidth = periodPeak > 0 ? Math.max((item.income / periodPeak) * 100, item.income > 0 ? 8 : 0) : 0;
              const expenseWidth = periodPeak > 0 ? Math.max((item.expense / periodPeak) * 100, item.expense > 0 ? 8 : 0) : 0;

              return (
                <div key={item.label} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold capitalize text-ink">{item.label}</p>
                      <div className="text-sm text-slate-500">
                        Resultado:{' '}
                        <MoneyValue
                          className="font-semibold text-slate-600"
                          value={formatCurrency(item.net)}
                        />
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        item.net >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {item.net >= 0 ? 'Positivo' : 'Pede atenção'}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                        <span>Receitas</span>
                        <MoneyValue value={formatCurrency(item.income)} />
                      </div>
                      <div className="h-2.5 rounded-full bg-emerald-100">
                        <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${incomeWidth}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                        <span>Despesas</span>
                        <MoneyValue value={formatCurrency(item.expense)} />
                      </div>
                      <div className="h-2.5 rounded-full bg-rose-100">
                        <div className="h-2.5 rounded-full bg-rose-500" style={{ width: `${expenseWidth}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="grid gap-4">
          <Card className="border-white/80 bg-white/92">
            <h2 className="text-lg font-bold text-ink">Seu perfil financeiro</h2>
            <div className="mt-4 grid gap-3">
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Faixa de renda</p>
                <p className="mt-2 text-lg font-bold text-ink">{data?.profile?.incomeLabel ?? '--'}</p>
              </div>
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Faixa de idade</p>
                <p className="mt-2 text-lg font-bold text-ink">{data?.profile?.ageBand ?? '--'}</p>
              </div>
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Melhor mês recente</p>
                <p className="mt-2 text-lg font-bold capitalize text-ink">{strongestMonth?.label ?? '--'}</p>
                <MoneyValue
                  className="mt-1 block text-sm font-semibold text-slate-600"
                  value={strongestMonth ? formatCurrency(strongestMonth.net) : 'Sem histórico suficiente'}
                />
              </div>
            </div>
          </Card>

        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <h2 className="text-lg font-bold text-ink">Comparativo de perfil</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Seu resultado é comparado com pessoas da mesma faixa de renda e idade.
            </p>
            <div className="mt-4 grid gap-3">
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Grupo de comparação</p>
                <p className="mt-2 text-base font-bold text-ink">{data?.comparison?.cohortLabel ?? '--'}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {data?.comparison?.sampleSize ?? 0} perfil(is) na leitura
                </p>
              </div>
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Resultado médio do grupo</p>
                <MoneyValue
                  className="mt-2 block text-xl font-black text-ink"
                  value={formatCurrency(data?.comparison?.averageMonthlyNet ?? 0)}
                />
              </div>
              <div className="rounded-[1.4rem] border border-slate-100 bg-slate-50/90 p-4">
                <p className="text-sm text-slate-500">Você está</p>
                <MoneyValue
                  className={`mt-2 block text-xl font-black ${comparisonDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
                  value={`${comparisonDelta >= 0 ? '+' : ''}${formatCurrency(comparisonDelta)}`}
                />
                <p className="mt-1 text-sm text-slate-500">em relação ao resultado médio do seu grupo</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)] xl:col-span-2">
          <div>
            <h2 className="text-lg font-bold text-ink">Onde o dinheiro mais saiu</h2>
            <p className="text-sm text-slate-500">
              Categorias que mais pesam nas saídas realizadas do período atual.
            </p>
          </div>

          <div className="mt-5 space-y-3">
            {data?.expenseBreakdown.map((item) => (
              <div key={item.categoryId} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color ?? '#d97706' }} />
                    <div>
                      <p className="font-semibold text-ink">{item.categoryName}</p>
                      <p className="text-sm text-slate-500">{formatPercentage(item.share)} das saídas</p>
                    </div>
                  </div>
                  <MoneyValue className="font-bold text-rose-700" value={formatCurrency(item.amount)} />
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-slate-100">
                  <div
                    className="h-2.5 rounded-full"
                    style={{
                      width: `${Math.max(item.share, item.share > 0 ? 8 : 0)}%`,
                      backgroundColor: item.color ?? '#d97706',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <div>
            <h2 className="text-lg font-bold text-ink">Compromissos recorrentes</h2>
            <p className="text-sm text-slate-500">
              O que volta a impactar sua rotina e merece atenção contínua.
            </p>
          </div>
          <div className="mt-5 space-y-3">
            {data?.recurringCommitments.map((item) => (
              <div key={item.id} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-4">
                <p className="font-semibold text-ink">{item.title}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {item.categoryName} em {item.accountName}
                </p>
                <p className="mt-1 text-sm text-slate-500">Próxima data: {formatDate(item.nextOccurrenceDate)}</p>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {item.intervalLabel}
                  </span>
                  <MoneyValue className="font-bold text-rose-700" value={formatCurrency(item.amount)} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <div>
            <h2 className="text-lg font-bold text-ink">Patrimônio por frente</h2>
            <p className="text-sm text-slate-500">
              Onde o valor acumulado está mais concentrado hoje.
            </p>
          </div>
          <div className="mt-5 space-y-3">
            {data?.patrimonyByType.map((item) => (
              <div key={item.type} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-ink">{item.label}</p>
                    <p className="text-sm text-slate-500">{formatPercentage(item.share)} do patrimônio</p>
                  </div>
                  <MoneyValue className="font-bold text-amber-700" value={formatCurrency(item.amount)} />
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-amber-100">
                  <div
                    className="h-2.5 rounded-full bg-amber-500"
                    style={{ width: `${Math.max(item.share, item.share > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-white/80 bg-white/92 shadow-[0_22px_60px_rgba(15,23,42,0.08)]">
          <div>
            <h2 className="text-lg font-bold text-ink">Base para recomendações futuras</h2>
            <p className="text-sm text-slate-500">
              Estes são os primeiros blocos que vão alimentar as próximas camadas de inteligência do nucon.
            </p>
          </div>
          <div className="mt-5 space-y-3">
            {data?.recommendations.map((item) => (
              <div key={item.id} className="rounded-[1.4rem] border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.tone === 'positive'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.tone === 'attention'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-sky-50 text-sky-700'
                    }`}
                  >
                    {item.tag}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                    prioridade {item.priority === 'high' ? 'alta' : item.priority === 'medium' ? 'média' : 'baixa'}
                  </span>
                </div>
                <p className="mt-3 font-semibold text-ink">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">{item.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}
