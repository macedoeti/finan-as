'use client';

import { useApiQuery } from './use-api-query';

export function useSettings() {
  return useApiQuery<{
    appName: string;
    supportEmail: string;
    locale: string;
    timezone: string;
    emailDelivery: {
      configured: boolean;
      fromEmail: string | null;
      fromName: string | null;
      hostLabel: string | null;
    };
  }>('/settings/basic');
}
