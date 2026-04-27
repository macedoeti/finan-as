'use client';

import { Card } from '@acme/ui';
import { formatDateTime } from '@acme/utils';
import { useAuditLogs } from '@/hooks/use-audit-logs';

export default function AuditLogsPage() {
  const { data, error, isLoading } = useAuditLogs();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Auditoria</h1>
        <p className="text-sm text-slate-500">
          Ultimos eventos de sistema para acompanhamento operacional.
        </p>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <Card className="overflow-hidden bg-white/85 p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Acao</th>
                <th className="px-4 py-3 font-medium">Entidade</th>
                <th className="px-4 py-3 font-medium">Usuario</th>
                <th className="px-4 py-3 font-medium">IP</th>
                <th className="px-4 py-3 font-medium">Data</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-4 font-semibold text-ink">{item.action}</td>
                  <td className="px-4 py-4 text-slate-600">
                    {item.entity}
                    {item.entityId ? ` (${item.entityId})` : ''}
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    {item.user ? `${item.user.name} (${item.user.email})` : 'Sistema'}
                  </td>
                  <td className="px-4 py-4 text-slate-600">{item.ipAddress ?? '-'}</td>
                  <td className="px-4 py-4 text-slate-600">{formatDateTime(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!data?.data.length && !isLoading ? (
          <div className="px-4 py-6 text-sm text-slate-500">
            Nenhum evento de auditoria encontrado.
          </div>
        ) : null}
      </Card>
    </div>
  );
}
