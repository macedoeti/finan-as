'use client';

import type { FamilyMemberSummary, PaginatedResponse } from '@acme/types';
import { useApiQuery } from './use-api-query';

export function useFamilyMembers() {
  return useApiQuery<PaginatedResponse<FamilyMemberSummary>>('/family-members?page=1&limit=50');
}
