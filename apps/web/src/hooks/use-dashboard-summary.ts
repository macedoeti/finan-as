'use client';

import { useApiQuery } from './use-api-query';

export function useDashboardSummary() {
  return useApiQuery<{
    metrics: { users: number; activeUsers: number; roles: number };
    recentAudits: Array<{ id: string; action: string; entity: string; createdAt: string }>;
  }>('/dashboard/summary');
}
