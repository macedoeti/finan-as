'use client';

import type { AccessRequestSummary, PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useAccessRequests(search = '', status?: 'PENDING' | 'APPROVED' | 'REJECTED') {
  const query = new URLSearchParams({
    page: '1',
    limit: '100',
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
  });

  return useApiQuery<PaginatedResponse<AccessRequestSummary>>(
    `/access-requests?${query.toString()}`,
  );
}
