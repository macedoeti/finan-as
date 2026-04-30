'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { RoleSummary } from '@acme/types';
import { getPermissionLabel } from '@acme/utils';
import { RoleDrawer } from '@/components/roles/role-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useRoles } from '@/hooks/use-roles';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { normalizeText } from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

export default function RolesPage() {
  const { showToast } = useFeedback();
  const { data, error, isLoading, reload } = useRoles();
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<RoleSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<RoleSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const roles = useMemo(() => {
    const query = normalizeText(search);

    return (data ?? []).filter((role) => {
      if (!query) {
        return true;
      }

      return (
        normalizeText(role.name).includes(query) ||
        normalizeText(role.description).includes(query)
      );
    });
  }, [data, search]);

  async function handleDeleteRole() {
    if (!roleToDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      await apiClient.delete(`/roles/${roleToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Perfil excluído',
        description: 'O perfil foi removido com sucesso.',
      });
      setRoleToDelete(null);
      await reload();
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Não foi possível excluir o perfil',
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
          <h1 className="text-2xl font-bold text-ink">Perfis</h1>
          <p className="text-sm text-slate-500">
            Organize os níveis de autonomia de cada pessoa com clareza e segurança.
          </p>
        </div>
        <Button
          onClick={() => {
            setSelectedRole(null);
            setIsOpen(true);
          }}
        >
          Novo perfil
        </Button>
      </div>

      <Card className="bg-white/90">
        <Input
          label="Buscar perfil"
          placeholder="Procure por nome ou objetivo do perfil"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Card>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {roles.map((role) => (
          <Card key={role.id} className="bg-white/85">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-ink">{role.name}</h2>
                  {role.isCore ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      Principal do sistema
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-slate-600">{role.description}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  {role.permissions.length} acessos liberados
                </p>
              </div>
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
                <span className="text-sm text-slate-500">Nenhum acesso vinculado.</span>
              )}
            </div>

            <div className="mt-5 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedRole(role);
                  setIsOpen(true);
                }}
              >
                Editar
              </Button>
              {!role.isCore ? (
                <Button variant="ghost" onClick={() => setRoleToDelete(role)}>
                  Excluir
                </Button>
              ) : (
                <p className="text-sm text-slate-500">
                  Esse perfil principal permanece protegido.
                </p>
              )}
            </div>
          </Card>
        ))}

        {!roles.length && !isLoading ? (
          <Card className="bg-white/85">
            <p className="text-sm text-slate-500">
              {(data?.length ?? 0) > 0
                ? 'Nenhum perfil combina com a busca feita agora.'
                : 'Nenhum perfil disponível no momento.'}
            </p>
          </Card>
        ) : null}
      </div>

      <RoleDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
        role={selectedRole}
      />

      <ConfirmationDialog
        confirmLabel="Excluir perfil"
        description={
          roleToDelete
            ? `Você está prestes a excluir o perfil "${roleToDelete.name}". Essa ação não poderá ser desfeita.`
            : ''
        }
        isLoading={isDeleting}
        isOpen={Boolean(roleToDelete)}
        title="Excluir perfil"
        tone="danger"
        onCancel={() => setRoleToDelete(null)}
        onConfirm={() => {
          void handleDeleteRole();
        }}
      />
    </div>
  );
}
