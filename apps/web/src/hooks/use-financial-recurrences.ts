'use client';

import type { FinancialRecurrenceSummary, PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useFinancialRecurrences() {
  return useApiQuery<PaginatedResponse<FinancialRecurrenceSummary>>(
    '/financial-recurrences?page=1&limit=50',
  );
}
