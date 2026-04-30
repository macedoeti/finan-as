'use client';

import { useApiQuery } from './use-api-query';

export function useDashboardSummary() {
  return useApiQuery<{
    metrics: {
      totalIncome: number;
      totalExpense: number;
      netResult: number;
      plannedExpense: number;
      activeAccounts: number;
      totalAssets: number;
      assetCount: number;
      dependentCount: number;
      totalFamilyCost: number;
    };
    period: {
      month: number;
      year: number;
      label: string;
    };
    topExpenseCategories: Array<{
      categoryId: string;
      categoryName: string;
      color: string | null;
      amount: number;
    }>;
    recentEntries: Array<{
      id: string;
      title: string;
      direction: 'INCOME' | 'EXPENSE';
      amount: number;
      status: 'PLANNED' | 'REALIZED' | 'CANCELED';
      transactionDate: string;
      category: { id: string; name: string; color: string | null };
      account: { id: string; name: string };
    }>;
  }>('/dashboard/summary');
}
