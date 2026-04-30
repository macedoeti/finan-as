'use client';

import type { FinancialCategorySummary } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useFinancialCategories(type?: 'INCOME' | 'EXPENSE') {
  const query = type ? `?type=${type}` : '';
  return useApiQuery<FinancialCategorySummary[]>(`/financial-categories${query}`);
}
