'use client';

import { Card } from '@acme/ui';
import { useDashboardSummary } from '@/hooks/use-dashboard-summary';
import { formatDateTime } from '@acme/utils';

export default function DashboardPage() {
  const { data, error, isLoading } = useDashboardSummary();

  return (
    <div className="space-y-6">
      {error ? (
        <Card className="border-amber-200 bg-amber-50">
          <h2 className="text-lg font-bold text-ink">Falha ao carregar o dashboard</h2>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Usuarios', value: data?.metrics.users ?? 0 },
          { label: 'Usuarios ativos', value: data?.metrics.activeUsers ?? 0 },
          { label: 'Perfis', value: data?.metrics.roles ?? 0 },
        ].map((metric) => (
          <Card key={metric.label} className="bg-white/85">
            <p className="text-sm text-slate-500">{metric.label}</p>
            <p className="mt-3 text-3xl font-bold text-ink">
              {isLoading ? '--' : metric.value}
            </p>
          </Card>
        ))}
      </section>

      <Card className="bg-white/85">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">Atividade recente</h2>
            <p className="text-sm text-slate-500">Ultimos eventos de auditoria</p>
          </div>
        </div>
        <div className="space-y-3">
          {data?.recentAudits?.map((item: { id: string; action: string; entity: string; createdAt: string }) => (
            <div key={item.id} className="rounded-2xl border border-slate-100 px-4 py-3">
              <p className="font-semibold text-ink">{item.action}</p>
              <p className="text-sm text-slate-500">
                {item.entity} em {formatDateTime(item.createdAt)}
              </p>
            </div>
          ))}
          {!data?.recentAudits?.length ? (
            <p className="text-sm text-slate-500">Nenhum evento registrado ainda.</p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
