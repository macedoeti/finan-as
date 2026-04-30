import { Injectable } from '@nestjs/common';
import { AssetType, FinancialEntryDirection, FinancialEntryStatus, IncomeRange } from '@prisma/client';
import type { AnalyticsOverview } from '@acme/types';
import { FinancialRecurrencesService } from '../financial-recurrences/financial-recurrences.service';
import { PrismaService } from '../prisma/prisma.service';

const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  MOVABLE: 'Bens móveis',
  REAL_ESTATE: 'Imóveis',
  VEHICLE: 'Veículos',
  INVESTMENT: 'Investimentos',
  OTHER: 'Outros ativos',
};

const INCOME_RANGE_LABELS: Record<IncomeRange, string> = {
  UP_TO_1000: 'Até R$ 1.000',
  FROM_1000_TO_5000: 'Entre R$ 1.000 e R$ 5.000',
  FROM_5000_TO_10000: 'Entre R$ 5.000 e R$ 10.000',
  FROM_10000_TO_20000: 'Entre R$ 10.000 e R$ 20.000',
  ABOVE_20000: 'Acima de R$ 20.000',
};

type TrendEntry = {
  direction: FinancialEntryDirection;
  amount: { toNumber(): number } | number;
  status: FinancialEntryStatus;
  competencyDate: Date;
};

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financialRecurrencesService: FinancialRecurrencesService,
  ) {}

  async getOverview(userId: string, months = 6, requestedYear?: number): Promise<AnalyticsOverview> {
    await this.financialRecurrencesService.syncDueRecurrences(userId);

    const now = new Date();
    const selectedYear = Math.min(requestedYear ?? now.getFullYear(), now.getFullYear());
    const currentCalendarYear = now.getFullYear();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const trendStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
    const currentYearStart = new Date(selectedYear, 0, 1);
    const previousYearStart = new Date(selectedYear - 1, 0, 1);
    const yearRangeStart = new Date(selectedYear - 4, 0, 1);
    const analyticsStart = trendStart < yearRangeStart ? trendStart : yearRangeStart;

    const [
      currentUser,
      analyticsEntries,
      currentMonthExpenses,
      realizedEntries,
      accounts,
      assets,
      recurrences,
      familyMembers,
    ] = await this.prisma.$transaction([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          birthDate: true,
          incomeRange: true,
        },
      }),
      this.prisma.financialEntry.findMany({
        where: {
          userId,
          competencyDate: {
            gte: analyticsStart,
            lt: nextMonthStart,
          },
          status: {
            not: FinancialEntryStatus.CANCELED,
          },
        },
        select: {
          direction: true,
          amount: true,
          status: true,
          competencyDate: true,
        },
      }),
      this.prisma.financialEntry.findMany({
        where: {
          userId,
          direction: FinancialEntryDirection.EXPENSE,
          status: FinancialEntryStatus.REALIZED,
          competencyDate: {
            gte: currentMonthStart,
            lt: nextMonthStart,
          },
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              color: true,
            },
          },
        },
      }),
      this.prisma.financialEntry.findMany({
        where: {
          userId,
          status: FinancialEntryStatus.REALIZED,
        },
        select: {
          accountId: true,
          amount: true,
          direction: true,
        },
      }),
      this.prisma.financialAccount.findMany({
        where: {
          userId,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          initialBalance: true,
        },
        orderBy: {
          name: 'asc',
        },
      }),
      this.prisma.asset.findMany({
        where: {
          userId,
          isActive: true,
        },
        select: {
          type: true,
          currentValue: true,
        },
      }),
      this.prisma.financialRecurrence.findMany({
        where: {
          userId,
          isActive: true,
          direction: FinancialEntryDirection.EXPENSE,
        },
        include: {
          account: {
            select: {
              name: true,
            },
          },
          category: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [{ amount: 'desc' }, { nextOccurrenceDate: 'asc' }],
        take: 6,
      }),
      this.prisma.familyMember.findMany({
        where: {
          userId,
        },
        select: {
          isDependent: true,
          paysPension: true,
          estimatedMonthlyCost: true,
          pensionAmount: true,
        },
      }),
    ]);

    const realizedAnalyticsEntries = analyticsEntries.filter(
      (entry) => entry.status === FinancialEntryStatus.REALIZED,
    );
    const age = this.getAge(currentUser.birthDate);
    const ageBand = this.getAgeBand(age);

    const monthlyTrend = this.buildMonthlyTrend(realizedAnalyticsEntries, trendStart, months);
    const yearTrend = this.buildYearTrend(realizedAnalyticsEntries, currentYearStart, now);
    const historicalYears = this.buildHistoricalYears(realizedAnalyticsEntries, selectedYear);
    const yearlyComparison = this.buildYearlyComparison(
      realizedAnalyticsEntries,
      currentYearStart,
      previousYearStart,
      selectedYear,
    );

    const currentMonthKey = this.getMonthKey(currentMonthStart);
    const previousMonthKey = this.getMonthKey(previousMonthStart);
    const currentMonthMetrics = monthlyTrend.find((item) => item.key === currentMonthKey);
    const previousMonthMetrics = monthlyTrend.find((item) => item.key === previousMonthKey);
    const currentIncome = currentMonthMetrics?.income ?? 0;
    const currentExpense = currentMonthMetrics?.expense ?? 0;
    const currentNet = currentMonthMetrics?.net ?? 0;
    const previousNet = previousMonthMetrics?.net ?? 0;
    const netDelta = currentNet - previousNet;
    const savingsRate = currentIncome > 0 ? (currentNet / currentIncome) * 100 : 0;

    const expenseBreakdown = this.buildExpenseBreakdown(currentMonthExpenses);
    const patrimonyByType = this.buildPatrimonyByType(assets);
    const accountDistribution = this.buildAccountDistribution(accounts, realizedEntries);
    const familyImpact = this.buildFamilyImpact(familyMembers);
    const comparison = await this.buildComparison({
      userId,
      months,
      ageBand,
      incomeRange: currentUser.incomeRange,
      currentIncome,
      currentExpense,
      currentNet,
      savingsRate,
    });
    const recommendations = this.buildRecommendations({
      currentIncome,
      currentExpense,
      currentNet,
      previousNet,
      savingsRate,
      familyImpact,
      expenseBreakdown,
      patrimonyByType,
      recurringCommitmentsCount: recurrences.length,
      yearlyComparison,
    });

    return {
      availableYears: Array.from({ length: 5 }, (_, index) => currentCalendarYear - index),
      period: {
        label: this.formatPeriodLabel(now),
        month: now.getMonth() + 1,
        year: currentCalendarYear,
        months,
        selectedYear,
      },
      headline: {
        currentIncome,
        currentExpense,
        currentNet,
        previousNet,
        netDelta,
        savingsRate,
      },
      monthlyTrend: monthlyTrend.map((item) => ({
        label: item.label,
        income: item.income,
        expense: item.expense,
        net: item.net,
      })),
      yearTrend,
      yearlyComparison,
      historicalYears,
      expenseBreakdown,
      patrimonyByType,
      accountDistribution,
      recurringCommitments: recurrences.map((item) => ({
        id: item.id,
        title: item.title,
        amount: Number(item.amount),
        nextOccurrenceDate: item.nextOccurrenceDate.toISOString(),
        intervalLabel: this.buildIntervalLabel(item.intervalValue, item.intervalUnit),
        accountName: item.account.name,
        categoryName: item.category.name,
      })),
      familyImpact,
      profile: {
        age,
        ageBand,
        incomeRange: currentUser.incomeRange,
        incomeLabel: currentUser.incomeRange
          ? INCOME_RANGE_LABELS[currentUser.incomeRange]
          : 'Faixa de renda ainda não informada',
      },
      comparison,
      recommendations,
    };
  }

  private buildMonthlyTrend(entries: TrendEntry[], trendStart: Date, months: number) {
    const buckets = new Map<
      string,
      { key: string; label: string; income: number; expense: number; net: number }
    >();

    for (let index = 0; index < months; index += 1) {
      const date = new Date(trendStart.getFullYear(), trendStart.getMonth() + index, 1);
      const key = this.getMonthKey(date);
      buckets.set(key, {
        key,
        label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date),
        income: 0,
        expense: 0,
        net: 0,
      });
    }

    for (const entry of entries) {
      const key = this.getMonthKey(entry.competencyDate);
      const bucket = buckets.get(key);
      if (!bucket) {
        continue;
      }

      const amount = Number(entry.amount);
      if (entry.direction === FinancialEntryDirection.INCOME) {
        bucket.income += amount;
      } else {
        bucket.expense += amount;
      }
      bucket.net = bucket.income - bucket.expense;
    }

    return Array.from(buckets.values());
  }

  private buildYearTrend(entries: TrendEntry[], yearStart: Date, now: Date): AnalyticsOverview['yearTrend'] {
    const buckets = new Map<number, { label: string; income: number; expense: number; net: number }>();
    const lastVisibleMonth =
      yearStart.getFullYear() === now.getFullYear() ? now.getMonth() : 11;

    for (let month = 0; month <= lastVisibleMonth; month += 1) {
      const date = new Date(yearStart.getFullYear(), month, 1);
      buckets.set(month, {
        label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date),
        income: 0,
        expense: 0,
        net: 0,
      });
    }

    for (const entry of entries) {
      if (entry.competencyDate.getFullYear() !== yearStart.getFullYear()) {
        continue;
      }

      const month = entry.competencyDate.getMonth();
      const bucket = buckets.get(month);
      if (!bucket) {
        continue;
      }

      const amount = Number(entry.amount);
      if (entry.direction === FinancialEntryDirection.INCOME) {
        bucket.income += amount;
      } else {
        bucket.expense += amount;
      }
      bucket.net = bucket.income - bucket.expense;
    }

    return Array.from(buckets.values());
  }

  private buildHistoricalYears(entries: TrendEntry[], currentYear: number): AnalyticsOverview['historicalYears'] {
    const buckets = new Map<number, { year: number; income: number; expense: number; net: number }>();

    for (let year = currentYear - 4; year <= currentYear; year += 1) {
      buckets.set(year, { year, income: 0, expense: 0, net: 0 });
    }

    for (const entry of entries) {
      const year = entry.competencyDate.getFullYear();
      const bucket = buckets.get(year);
      if (!bucket) {
        continue;
      }

      const amount = Number(entry.amount);
      if (entry.direction === FinancialEntryDirection.INCOME) {
        bucket.income += amount;
      } else {
        bucket.expense += amount;
      }
      bucket.net = bucket.income - bucket.expense;
    }

    return Array.from(buckets.values());
  }

  private buildYearlyComparison(
    entries: TrendEntry[],
    currentYearStart: Date,
    previousYearStart: Date,
    currentYear: number,
  ): AnalyticsOverview['yearlyComparison'] {
    const summary = {
      currentIncome: 0,
      currentExpense: 0,
      previousIncome: 0,
      previousExpense: 0,
    };

    for (const entry of entries) {
      const amount = Number(entry.amount);
      const year = entry.competencyDate.getFullYear();
      if (year === currentYearStart.getFullYear()) {
        if (entry.direction === FinancialEntryDirection.INCOME) {
          summary.currentIncome += amount;
        } else {
          summary.currentExpense += amount;
        }
      }
      if (year === previousYearStart.getFullYear()) {
        if (entry.direction === FinancialEntryDirection.INCOME) {
          summary.previousIncome += amount;
        } else {
          summary.previousExpense += amount;
        }
      }
    }

    const currentNet = summary.currentIncome - summary.currentExpense;
    const previousNet = summary.previousIncome - summary.previousExpense;
    const netDelta = currentNet - previousNet;
    const netGrowthRate = previousNet !== 0 ? (netDelta / Math.abs(previousNet)) * 100 : 0;

    return {
      currentYear,
      previousYear: currentYear - 1,
      currentIncome: summary.currentIncome,
      currentExpense: summary.currentExpense,
      currentNet,
      previousIncome: summary.previousIncome,
      previousExpense: summary.previousExpense,
      previousNet,
      netDelta,
      netGrowthRate,
    };
  }

  private buildExpenseBreakdown(
    entries: Array<{
      amount: { toNumber(): number } | number;
      category: { id: string; name: string; color: string | null };
    }>,
  ): AnalyticsOverview['expenseBreakdown'] {
    const grouped = new Map<string, { categoryId: string; categoryName: string; color: string | null; amount: number }>();

    for (const entry of entries) {
      const current = grouped.get(entry.category.id);
      const amount = Number(entry.amount);
      if (current) {
        current.amount += amount;
      } else {
        grouped.set(entry.category.id, {
          categoryId: entry.category.id,
          categoryName: entry.category.name,
          color: entry.category.color,
          amount,
        });
      }
    }

    const rows = Array.from(grouped.values()).sort((left, right) => right.amount - left.amount);
    const total = rows.reduce((sum, item) => sum + item.amount, 0);

    return rows.map((item) => ({
      ...item,
      share: total > 0 ? (item.amount / total) * 100 : 0,
    }));
  }

  private buildPatrimonyByType(
    assets: Array<{ type: AssetType; currentValue: { toNumber(): number } | number }>,
  ): AnalyticsOverview['patrimonyByType'] {
    const grouped = new Map<AssetType, number>();

    for (const asset of assets) {
      grouped.set(asset.type, (grouped.get(asset.type) ?? 0) + Number(asset.currentValue));
    }

    const rows = Array.from(grouped.entries())
      .map(([type, amount]) => ({
        type,
        label: ASSET_TYPE_LABELS[type],
        amount,
      }))
      .sort((left, right) => right.amount - left.amount);

    const total = rows.reduce((sum, item) => sum + item.amount, 0);

    return rows.map((item) => ({
      ...item,
      share: total > 0 ? (item.amount / total) * 100 : 0,
    }));
  }

  private buildAccountDistribution(
    accounts: Array<{ id: string; name: string; initialBalance: { toNumber(): number } | number }>,
    entries: Array<{
      accountId: string;
      amount: { toNumber(): number } | number;
      direction: FinancialEntryDirection;
    }>,
  ): AnalyticsOverview['accountDistribution'] {
    const movementByAccount = new Map<string, number>();

    for (const entry of entries) {
      const signedAmount =
        entry.direction === FinancialEntryDirection.INCOME ? Number(entry.amount) : -Number(entry.amount);
      movementByAccount.set(entry.accountId, (movementByAccount.get(entry.accountId) ?? 0) + signedAmount);
    }

    return accounts
      .map((account) => ({
        accountId: account.id,
        accountName: account.name,
        estimatedBalance: Number(account.initialBalance) + (movementByAccount.get(account.id) ?? 0),
      }))
      .sort((left, right) => right.estimatedBalance - left.estimatedBalance);
  }

  private buildFamilyImpact(
    familyMembers: Array<{
      isDependent: boolean;
      paysPension: boolean;
      estimatedMonthlyCost: { toNumber(): number } | number | null;
      pensionAmount: { toNumber(): number } | number | null;
    }>,
  ): AnalyticsOverview['familyImpact'] {
    return {
      dependentCount: familyMembers.filter((item) => item.isDependent).length,
      peopleCount: familyMembers.length,
      monthlySupport: familyMembers.reduce(
        (sum, item) => sum + Number(item.estimatedMonthlyCost ?? 0) + Number(item.pensionAmount ?? 0),
        0,
      ),
      pensionCount: familyMembers.filter((item) => item.paysPension).length,
    };
  }

  private async buildComparison(input: {
    userId: string;
    months: number;
    ageBand: string;
    incomeRange: IncomeRange | null;
    currentIncome: number;
    currentExpense: number;
    currentNet: number;
    savingsRate: number;
  }): Promise<AnalyticsOverview['comparison']> {
    const cohortUsers = await this.prisma.user.findMany({
      where: {
        id: { not: input.userId },
        incomeRange: input.incomeRange ?? undefined,
      },
      select: {
        id: true,
        birthDate: true,
      },
    });

    const cohortIds = cohortUsers
      .filter((user) => this.getAgeBand(this.getAge(user.birthDate)) === input.ageBand)
      .map((user) => user.id);

    if (!cohortIds.length) {
      return {
        cohortLabel: `${input.ageBand} · ${input.incomeRange ? INCOME_RANGE_LABELS[input.incomeRange] : 'Faixa aberta'}`,
        sampleSize: 1,
        averageMonthlyIncome: input.currentIncome,
        averageMonthlyExpense: input.currentExpense,
        averageMonthlyNet: input.currentNet,
        averageSavingsRate: input.savingsRate,
      };
    }

    const rangeStart = new Date();
    rangeStart.setMonth(rangeStart.getMonth() - (input.months - 1));
    rangeStart.setDate(1);
    rangeStart.setHours(0, 0, 0, 0);

    const entries = await this.prisma.financialEntry.findMany({
      where: {
        userId: { in: cohortIds },
        status: FinancialEntryStatus.REALIZED,
        competencyDate: {
          gte: rangeStart,
        },
      },
      select: {
        userId: true,
        amount: true,
        direction: true,
      },
    });

    const grouped = new Map<string, { income: number; expense: number }>();
    for (const userId of cohortIds) {
      grouped.set(userId, { income: 0, expense: 0 });
    }

    for (const entry of entries) {
      const bucket = grouped.get(entry.userId);
      if (!bucket) {
        continue;
      }
      if (entry.direction === FinancialEntryDirection.INCOME) {
        bucket.income += Number(entry.amount);
      } else {
        bucket.expense += Number(entry.amount);
      }
    }

    const totals = Array.from(grouped.values()).map((item) => {
      const averageMonthlyIncome = item.income / input.months;
      const averageMonthlyExpense = item.expense / input.months;
      const averageMonthlyNet = averageMonthlyIncome - averageMonthlyExpense;
      const averageSavingsRate =
        averageMonthlyIncome > 0 ? (averageMonthlyNet / averageMonthlyIncome) * 100 : 0;

      return {
        averageMonthlyIncome,
        averageMonthlyExpense,
        averageMonthlyNet,
        averageSavingsRate,
      };
    });

    const sampleSize = totals.length;
    const sum = totals.reduce(
      (carry, item) => ({
        income: carry.income + item.averageMonthlyIncome,
        expense: carry.expense + item.averageMonthlyExpense,
        net: carry.net + item.averageMonthlyNet,
        rate: carry.rate + item.averageSavingsRate,
      }),
      { income: 0, expense: 0, net: 0, rate: 0 },
    );

    return {
      cohortLabel: `${input.ageBand} · ${input.incomeRange ? INCOME_RANGE_LABELS[input.incomeRange] : 'Faixa aberta'}`,
      sampleSize,
      averageMonthlyIncome: sum.income / sampleSize,
      averageMonthlyExpense: sum.expense / sampleSize,
      averageMonthlyNet: sum.net / sampleSize,
      averageSavingsRate: sum.rate / sampleSize,
    };
  }

  private buildRecommendations(input: {
    currentIncome: number;
    currentExpense: number;
    currentNet: number;
    previousNet: number;
    savingsRate: number;
    familyImpact: AnalyticsOverview['familyImpact'];
    expenseBreakdown: AnalyticsOverview['expenseBreakdown'];
    patrimonyByType: AnalyticsOverview['patrimonyByType'];
    recurringCommitmentsCount: number;
    yearlyComparison: AnalyticsOverview['yearlyComparison'];
  }): AnalyticsOverview['recommendations'] {
    const recommendations: AnalyticsOverview['recommendations'] = [];
    const topExpense = input.expenseBreakdown[0];
    const patrimonyShare = input.patrimonyByType.find((item) => item.type === 'INVESTMENT');

    if (input.yearlyComparison.currentNet <= 0) {
      recommendations.push({
        id: 'annual-recovery',
        title: 'Seu ano pede recuperação de margem',
        description:
          'O resultado acumulado do ano está pressionado. O foco agora é conter saídas concentradas e proteger o fluxo dos próximos meses.',
        tone: 'attention',
        priority: 'high',
        tag: 'Resultado anual',
      });
    } else if (input.yearlyComparison.netGrowthRate > 8) {
      recommendations.push({
        id: 'annual-growth',
        title: 'Seu ano está crescendo melhor que o anterior',
        description:
          'Existe uma evolução consistente no acumulado anual. Esse é um bom momento para transformar ganho em patrimônio e disciplina de longo prazo.',
        tone: 'positive',
        priority: 'medium',
        tag: 'Crescimento anual',
      });
    }

    if (input.currentNet <= 0) {
      recommendations.push({
        id: 'net-recovery',
        title: 'Retomar margem positiva no próximo ciclo',
        description:
          'Suas saídas já estão pressionando o resultado do período. Vale revisar os gastos mais fortes e reduzir o que não sustenta sua rotina essencial.',
        tone: 'attention',
        priority: 'high',
        tag: 'Estabilidade financeira',
      });
    } else {
      recommendations.push({
        id: 'protect-positive-margin',
        title: 'Transformar sobra em construção real',
        description:
          'Você já está fechando o período no positivo. O próximo salto é transformar parte dessa sobra em patrimônio protegido ou meta de longo prazo.',
        tone: 'positive',
        priority: 'medium',
        tag: 'Construção patrimonial',
      });
    }

    if (topExpense && topExpense.share >= 28) {
      recommendations.push({
        id: 'expense-concentration',
        title: `Reduzir a concentração em ${topExpense.categoryName.toLowerCase()}`,
        description:
          'Uma única frente está puxando boa parte das suas saídas. Esse tipo de concentração é um bom alvo para renegociação, substituição ou teto mensal.',
        tone: 'opportunity',
        priority: 'high',
        tag: 'Eficiência do orçamento',
      });
    }

    if (input.familyImpact.monthlySupport > input.currentIncome * 0.25) {
      recommendations.push({
        id: 'family-support',
        title: 'Trazer o custo familiar para o centro do planejamento',
        description:
          'Os compromissos com dependentes e apoio familiar já têm peso relevante. Vale criar uma reserva própria para isso e evitar que essas saídas sejam tratadas como imprevistos.',
        tone: 'attention',
        priority: 'medium',
        tag: 'Família e previsibilidade',
      });
    }

    if (!patrimonyShare || patrimonyShare.share < 10) {
      recommendations.push({
        id: 'patrimony-balance',
        title: 'Equilibrar patrimônio com mais ativos de reserva',
        description:
          'Seu mapa patrimonial ainda pode crescer em ativos líquidos e de proteção. Isso ajuda a reduzir pressão sobre a conta do dia a dia e melhora sua segurança financeira.',
        tone: 'opportunity',
        priority: 'medium',
        tag: 'Resiliência patrimonial',
      });
    }

    if (input.recurringCommitmentsCount === 0) {
      recommendations.push({
        id: 'recurring-visibility',
        title: 'Registrar compromissos recorrentes',
        description:
          'Ainda existe espaço para automatizar sua visão de rotina. Ao cadastrar compromissos recorrentes, o nucon passa a antecipar impacto financeiro e melhora a previsibilidade.',
        tone: 'opportunity',
        priority: 'low',
        tag: 'Organização recorrente',
      });
    }

    return recommendations.slice(0, 5);
  }

  private formatPeriodLabel(date: Date) {
    const label = new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).format(date);

    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  private buildIntervalLabel(value: number, unit: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR') {
    const labels = {
      DAY: value === 1 ? 'Todo dia' : `A cada ${value} dias`,
      WEEK: value === 1 ? 'Toda semana' : `A cada ${value} semanas`,
      MONTH: value === 1 ? 'Todo mês' : `A cada ${value} meses`,
      YEAR: value === 1 ? 'Todo ano' : `A cada ${value} anos`,
    };

    return labels[unit];
  }

  private getMonthKey(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  private getAge(value: Date | null) {
    if (!value) {
      return null;
    }

    const today = new Date();
    let age = today.getFullYear() - value.getFullYear();
    const monthDiff = today.getMonth() - value.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < value.getDate())) {
      age -= 1;
    }

    return age >= 0 ? age : null;
  }

  private getAgeBand(age: number | null) {
    if (age === null) {
      return 'Idade ainda não informada';
    }
    if (age <= 24) {
      return '18 a 24 anos';
    }
    if (age <= 34) {
      return '25 a 34 anos';
    }
    if (age <= 44) {
      return '35 a 44 anos';
    }
    if (age <= 54) {
      return '45 a 54 anos';
    }
    return '55 anos ou mais';
  }
}
