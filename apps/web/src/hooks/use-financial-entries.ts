'use client';

import type { FinancialEntrySummary, PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useFinancialEntries(direction?: 'INCOME' | 'EXPENSE') {
  const query = new URLSearchParams({
    page: '1',
    limit: '50',
    ...(direction ? { direction } : {}),
  });

  return useApiQuery<PaginatedResponse<FinancialEntrySummary>>(`/financial-entries?${query.toString()}`);
}
