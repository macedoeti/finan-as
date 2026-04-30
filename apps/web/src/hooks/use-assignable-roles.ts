'use client';

import type { RoleSummary } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useAssignableRoles() {
  return useApiQuery<RoleSummary[]>('/roles/assignable');
}
