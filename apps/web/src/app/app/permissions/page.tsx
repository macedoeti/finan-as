'use client';

import { Card } from '@acme/ui';
import { getPermissionLabel } from '@acme/utils';
import { usePermissions } from '@/hooks/use-permissions';

export default function PermissionsPage() {
  const { data, error, isLoading } = usePermissions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Permissoes</h1>
        <p className="text-sm text-slate-500">
          Relacao das acoes que podem ser liberadas para cada perfil.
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
                <th className="px-4 py-3 font-medium">Acao liberada</th>
                <th className="px-4 py-3 font-medium">Referencia tecnica</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((permission) => (
                <tr key={permission.id} className="border-t border-slate-100">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-ink">
                      {getPermissionLabel(permission.code)}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{permission.description}</p>
                  </td>
                  <td className="px-4 py-4 font-mono text-sm text-slate-500">
                    {permission.code}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!data?.length && !isLoading ? (
          <div className="px-4 py-6 text-sm text-slate-500">Nenhuma permissao encontrada.</div>
        ) : null}
      </Card>
    </div>
  );
}
