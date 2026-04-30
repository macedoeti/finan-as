'use client';

import type { PermissionSummary } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function usePermissions() {
  return useApiQuery<PermissionSummary[]>('/permissions');
}
