'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { PermissionSummary } from '@acme/types';
import { getPermissionLabel } from '@acme/utils';
import { PermissionDrawer } from '@/components/permissions/permission-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { usePermissions } from '@/hooks/use-permissions';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { getPermissionAreaLabel, normalizeText } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

export default function PermissionsPage() {
  const { showToast } = useFeedback();
  const { data, error, isLoading, reload } = usePermissions();
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [selectedPermission, setSelectedPermission] = useState<PermissionSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [permissionToDelete, setPermissionToDelete] = useState<PermissionSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const permissionItems = data ?? [];

  const areas = useMemo(
    () =>
      [...new Set(permissionItems.map((permission) => getPermissionAreaLabel(permission.code)))].sort(),
    [permissionItems],
  );

  const permissions = useMemo(() => {
    const query = normalizeText(search);

    return permissionItems.filter((permission) => {
      const matchesSearch =
        !query ||
        normalizeText(getPermissionLabel(permission.code)).includes(query) ||
        normalizeText(permission.description).includes(query) ||
        normalizeText(getPermissionAreaLabel(permission.code)).includes(query) ||
        normalizeText(permission.code).includes(query);
      const matchesArea =
        areaFilter === 'ALL' || getPermissionAreaLabel(permission.code) === areaFilter;

      return matchesSearch && matchesArea;
    });
  }, [areaFilter, permissionItems, search]);

  async function handleDeletePermission() {
    if (!permissionToDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      await apiClient.delete(`/permissions/${permissionToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Permissão excluída',
        description: 'A regra de acesso foi removida com sucesso.',
      });
      setPermissionToDelete(null);
      await reload();
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Não foi possível excluir a permissão',
        description: getUserFacingErrorMessage(error, 'Tente novamente em instantes.'),
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Permissões</h1>
          <p className="text-sm text-slate-500">
            Cuide das regras de acesso com clareza, sem expor mais detalhes técnicos do que o necessário.
          </p>
        </div>
        <Button
          onClick={() => {
            setSelectedPermission(null);
            setIsOpen(true);
          }}
        >
          Nova permissão
        </Button>
      </div>

      <Card className="bg-white/90">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Input
            label="Buscar acesso"
            placeholder="Procure por ação, descrição, área ou código"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Área
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={areaFilter}
              onChange={(event) => setAreaFilter(event.target.value)}
            >
              <option value="ALL">Todas</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </label>
        </div>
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
                <th className="px-4 py-3 font-medium">Área</th>
                <th className="px-4 py-3 font-medium">Acesso liberado</th>
                <th className="px-4 py-3 font-medium">Código interno</th>
                <th className="px-4 py-3 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((permission) => (
                <tr key={permission.id} className="border-t border-slate-100">
                  <td className="px-4 py-4 text-slate-600">
                    {getPermissionAreaLabel(permission.code)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-ink">
                        {getPermissionLabel(permission.code)}
                      </p>
                      {permission.isCore ? (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                          Principal do sistema
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{permission.description}</p>
                  </td>
                  <td className="px-4 py-4 font-mono text-sm text-slate-500">
                    {permission.code}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setSelectedPermission(permission);
                          setIsOpen(true);
                        }}
                      >
                        Editar
                      </Button>
                      {!permission.isCore ? (
                        <Button variant="ghost" onClick={() => setPermissionToDelete(permission)}>
                          Excluir
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!permissions.length && !isLoading ? (
          <div className="px-4 py-6 text-sm text-slate-500">
            {permissionItems.length > 0
              ? 'Nenhuma permissão combina com os filtros escolhidos.'
              : 'Nenhuma permissão encontrada por aqui.'}
          </div>
        ) : null}
      </Card>

      <PermissionDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
        permission={selectedPermission}
      />

      <ConfirmationDialog
        confirmLabel="Excluir permissão"
        description={
          permissionToDelete
            ? `Você está prestes a excluir a permissão "${getPermissionLabel(permissionToDelete.code)}". Essa ação não poderá ser desfeita.`
            : ''
        }
        isLoading={isDeleting}
        isOpen={Boolean(permissionToDelete)}
        title="Excluir permissão"
        tone="danger"
        onCancel={() => setPermissionToDelete(null)}
        onConfirm={() => {
          void handleDeletePermission();
        }}
      />
    </div>
  );
}
