'use client';

import type { FinancialAccountSummary, PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useFinancialAccounts() {
  return useApiQuery<PaginatedResponse<FinancialAccountSummary>>('/financial-accounts?page=1&limit=50');
}
