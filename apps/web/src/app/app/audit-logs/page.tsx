'use client';

import { useMemo, useState } from 'react';
import { Card, Input } from '@acme/ui';
import { formatDateTime } from '@acme/utils';
import { useAuditLogs } from '@/hooks/use-audit-logs';
import { getAuditActionLabel, getAuditEntityLabel, normalizeText } from '@/lib/financial-ui';

export default function AuditLogsPage() {
  const { data, error, isLoading } = useAuditLogs();
  const [search, setSearch] = useState('');

  const logs = useMemo(() => {
    const query = normalizeText(search);

    return (data?.data ?? []).filter((item) => {
      if (!query) {
        return true;
      }

      return (
        normalizeText(getAuditActionLabel(item.action)).includes(query) ||
        normalizeText(getAuditEntityLabel(item.entity)).includes(query) ||
        normalizeText(item.user?.name ?? '').includes(query) ||
        normalizeText(item.user?.email ?? '').includes(query)
      );
    });
  }, [data?.data, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Auditoria</h1>
        <p className="text-sm text-slate-500">
          Acompanhe os principais movimentos do sistema e quem passou por cada etapa.
        </p>
      </div>

      <Card className="bg-white/90">
        <Input
          label="Buscar evento"
          placeholder="Procure por ação, área, nome ou e-mail"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Card>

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
                <th className="px-4 py-3 font-medium">Movimento</th>
                <th className="px-4 py-3 font-medium">Área</th>
                <th className="px-4 py-3 font-medium">Responsável</th>
                <th className="px-4 py-3 font-medium">IP</th>
                <th className="px-4 py-3 font-medium">Data</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-4 font-semibold text-ink">
                    {getAuditActionLabel(item.action)}
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    {getAuditEntityLabel(item.entity)}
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

        {!logs.length && !isLoading ? (
          <div className="px-4 py-6 text-sm text-slate-500">
            {(data?.data?.length ?? 0) > 0
              ? 'Nenhum evento combina com a busca feita agora.'
              : 'Nenhum evento de auditoria encontrado.'}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
