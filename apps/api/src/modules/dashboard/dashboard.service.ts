import { Injectable } from '@nestjs/common';
import { FinancialRecurrencesService } from '../financial-recurrences/financial-recurrences.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financialRecurrencesService: FinancialRecurrencesService,
  ) {}

  async getSummary(userId: string) {
    await this.financialRecurrencesService.syncDueRecurrences(userId);

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const periodLabel = new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).format(now);

    const [
      incomeAggregate,
      expenseAggregate,
      plannedExpenseAggregate,
      activeAccounts,
      recentEntries,
      expenseGroups,
      assetsAggregate,
      assetCount,
      dependentCount,
      familyCostAggregate,
    ] =
      await this.prisma.$transaction([
        this.prisma.financialEntry.aggregate({
          where: {
            userId,
            direction: 'INCOME',
            status: 'REALIZED',
            competencyDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
          _sum: {
            amount: true,
          },
        }),
        this.prisma.financialEntry.aggregate({
          where: {
            userId,
            direction: 'EXPENSE',
            status: 'REALIZED',
            competencyDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
          _sum: {
            amount: true,
          },
        }),
        this.prisma.financialEntry.aggregate({
          where: {
            userId,
            direction: 'EXPENSE',
            status: 'PLANNED',
            competencyDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
          _sum: {
            amount: true,
          },
        }),
        this.prisma.financialAccount.count({
          where: {
            userId,
            isActive: true,
          },
        }),
        this.prisma.financialEntry.findMany({
          where: {
            userId,
            status: 'REALIZED',
            transactionDate: {
              lte: now,
            },
          },
          take: 5,
          orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
          include: {
            account: true,
            category: true,
          },
        }),
        this.prisma.financialEntry.groupBy({
          by: ['categoryId'],
          where: {
            userId,
            direction: 'EXPENSE',
            status: 'REALIZED',
            competencyDate: {
              gte: monthStart,
              lt: nextMonthStart,
            },
          },
          _sum: {
            amount: true,
          },
          orderBy: {
            _sum: {
              amount: 'desc',
            },
          },
          take: 5,
        }),
        this.prisma.asset.aggregate({
          where: {
            userId,
            isActive: true,
          },
          _sum: {
            currentValue: true,
          },
        }),
        this.prisma.asset.count({
          where: {
            userId,
            isActive: true,
          },
        }),
        this.prisma.familyMember.count({
          where: {
            userId,
            isDependent: true,
          },
        }),
        this.prisma.familyMember.aggregate({
          where: {
            userId,
          },
          _sum: {
            estimatedMonthlyCost: true,
            pensionAmount: true,
          },
        }),
      ]);

    const categoryIds = expenseGroups.map((group) => group.categoryId);
    const categories = categoryIds.length
      ? await this.prisma.financialCategory.findMany({
          where: {
            id: {
              in: categoryIds,
            },
          },
          select: {
            id: true,
            name: true,
            color: true,
          },
        })
      : [];

    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    const totalIncome = Number(incomeAggregate._sum.amount ?? 0);
    const totalExpense = Number(expenseAggregate._sum.amount ?? 0);
    const plannedExpense = Number(plannedExpenseAggregate._sum.amount ?? 0);
    const totalAssets = Number(assetsAggregate._sum.currentValue ?? 0);
    const totalFamilyCost =
      Number(familyCostAggregate._sum.estimatedMonthlyCost ?? 0) +
      Number(familyCostAggregate._sum.pensionAmount ?? 0);

    return {
      metrics: {
        totalIncome,
        totalExpense,
        netResult: totalIncome - totalExpense,
        plannedExpense,
        activeAccounts,
        totalAssets,
        assetCount,
        dependentCount,
        totalFamilyCost,
      },
      period: {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        label: periodLabel.charAt(0).toUpperCase() + periodLabel.slice(1),
      },
      topExpenseCategories: expenseGroups.map((group) => ({
        categoryId: group.categoryId,
        categoryName: categoryMap.get(group.categoryId)?.name ?? 'Categoria removida',
        color: categoryMap.get(group.categoryId)?.color ?? null,
        amount: Number(group._sum?.amount ?? 0),
      })),
      recentEntries: recentEntries.map((entry) => ({
        id: entry.id,
        title: entry.title,
        direction: entry.direction,
        amount: Number(entry.amount),
        status: entry.status,
        transactionDate: entry.transactionDate.toISOString(),
        category: {
          id: entry.category.id,
          name: entry.category.name,
          color: entry.category.color,
        },
        account: {
          id: entry.account.id,
          name: entry.account.name,
        },
      })),
    };
  }
}
