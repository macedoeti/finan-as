'use client';

import { useEffect } from 'react';
import { Button, Card } from '@acme/ui';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-xl border-rose-200 bg-rose-50">
        <h1 className="text-2xl font-bold text-ink">Falha ao carregar a area interna</h1>
        <p className="mt-3 text-sm text-slate-700">
          Ocorreu um erro ao carregar esta tela. Tente novamente. Se o problema continuar,
          recarregue a pagina.
        </p>
        <p className="mt-4 rounded-xl bg-white/80 px-4 py-3 text-sm text-rose-700">
          {error.message || 'Erro inesperado.'}
        </p>
        <div className="mt-5">
          <Button onClick={reset}>Tentar novamente</Button>
        </div>
      </Card>
    </div>
  );
}
