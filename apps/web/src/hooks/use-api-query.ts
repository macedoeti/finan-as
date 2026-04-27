'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

export function useApiQuery<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<T>(path);
      setData(response);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Falha ao carregar dados');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [path]);

  return {
    data,
    error,
    isLoading,
    reload: load,
  };
}
