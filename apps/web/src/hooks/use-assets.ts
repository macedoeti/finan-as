'use client';

import type { AssetSummary, PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useAssets() {
  return useApiQuery<PaginatedResponse<AssetSummary>>('/assets?page=1&limit=50');
}
