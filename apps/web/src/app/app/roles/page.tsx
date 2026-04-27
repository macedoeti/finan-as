'use client';

import { Card } from '@acme/ui';
import type { RoleSummary } from '@acme/types';
import { getPermissionLabel } from '@acme/utils';
import { useRoles } from '@/hooks/use-roles';

export default function RolesPage() {
  const { data, error, isLoading } = useRoles();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Perfis</h1>
        <p className="text-sm text-slate-500">
          Visualize os perfis disponiveis e o que cada um pode acessar no sistema.
        </p>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {data?.map((role: RoleSummary) => (
          <Card key={role.id} className="bg-white/85">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-ink">{role.name}</h2>
              <p className="text-sm text-slate-600">{role.description}</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {role.permissions.length ? (
                role.permissions.map((permission) => (
                  <span
                    key={permission}
                    className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                  >
                    {getPermissionLabel(permission)}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">Nenhuma permissao vinculada.</span>
              )}
            </div>
          </Card>
        ))}

        {!data?.length && !isLoading ? (
          <Card className="bg-white/85">
            <p className="text-sm text-slate-500">Nenhum perfil encontrado.</p>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
