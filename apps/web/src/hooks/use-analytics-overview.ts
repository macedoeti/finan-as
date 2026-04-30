'use client';

import type { AnalyticsOverview } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useAnalyticsOverview(months: 3 | 6 | 12, year?: number) {
  const search = new URLSearchParams({ months: String(months) });
  if (year) {
    search.set('year', String(year));
  }

  return useApiQuery<AnalyticsOverview>(`/analytics/overview?${search.toString()}`);
}
