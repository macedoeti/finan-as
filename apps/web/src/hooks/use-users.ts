'use client';

import type { PaginatedResponse, UserSummary } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useUsers() {
  return useApiQuery<PaginatedResponse<UserSummary>>('/users?page=1&limit=20');
}
