'use client';

import type { PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

interface AuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export function useAuditLogs() {
  return useApiQuery<PaginatedResponse<AuditLogItem>>('/audit-logs?page=1&limit=20');
}
