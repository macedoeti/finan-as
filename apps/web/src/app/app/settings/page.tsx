'use client';

import { Card } from '@acme/ui';
import { useSettings } from '@/hooks/use-settings';

export default function SettingsPage() {
  const { data, error } = useSettings();

  return (
    <Card>
      <h1 className="text-2xl font-bold text-ink">Configuracoes</h1>
      {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Aplicacao</p>
          <p className="mt-2 font-semibold text-ink">{data?.appName}</p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Suporte</p>
          <p className="mt-2 font-semibold text-ink">{data?.supportEmail}</p>
        </div>
      </div>
    </Card>
  );
}
