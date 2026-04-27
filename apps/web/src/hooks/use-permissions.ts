'use client';

import type { PermissionCode } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function usePermissions() {
  return useApiQuery<Array<{ id: string; code: PermissionCode; description: string }>>(
    '/permissions',
  );
}
