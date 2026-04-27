'use client';

import { useApiQuery } from './use-api-query';

export function useSettings() {
  return useApiQuery<{
    appName: string;
    supportEmail: string;
    locale: string;
    timezone: string;
  }>('/settings/basic');
}
