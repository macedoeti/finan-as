'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import { formatDateTime } from '@acme/utils';
import { UserDrawer } from '@/components/users/user-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { useUsers } from '@/hooks/use-users';
import type { UserSummary } from '@acme/types';
import { apiClient } from '@/lib/api-client';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import {
  getAgeFromDate,
  INCOME_RANGE_LABELS,
  normalizeText,
  USER_STATUS_LABELS,
} from '@/lib/financial-ui';
import { useFeedback } from '@/providers/feedback-provider';

export default function UsersPage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useUsers();
  const [selectedUser, setSelectedUser] = useState<UserSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING'>(
    'ALL',
  );
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [userToDelete, setUserToDelete] = useState<UserSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const allUsers = data?.data ?? [];
  const roleOptions = useMemo(
    () => [...new Set(allUsers.flatMap((user) => user.roles.map((role) => role.name)))].sort(),
    [allUsers],
  );

  const counters = useMemo(
    () => ({
      total: allUsers.length,
      active: allUsers.filter((user) => user.status === 'ACTIVE').length,
      pending: allUsers.filter((user) => user.status === 'PENDING').length,
      inactive: allUsers.filter((user) => user.status === 'INACTIVE').length,
    }),
    [allUsers],
  );

  const users = useMemo(() => {
    const query = normalizeText(search);

    return allUsers.filter((user) => {
      const matchesSearch =
        !query ||
        normalizeText(user.name).includes(query) ||
        normalizeText(user.email).includes(query);
      const matchesStatus = statusFilter === 'ALL' || user.status === statusFilter;
      const matchesRole =
        roleFilter === 'ALL' || user.roles.some((role) => role.name === roleFilter);

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [allUsers, roleFilter, search, statusFilter]);

  async function handleDeleteUser() {
    if (!userToDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      await apiClient.delete(`/users/${userToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Acesso removido',
        description: 'A pessoa foi retirada do sistema com sucesso.',
      });
      setUserToDelete(null);
      await reload();
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível excluir agora',
        description: getUserFacingErrorMessage(
          caughtError,
          'Tente novamente em instantes.',
        ),
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <span className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">
            Administração de acessos
          </span>
          <div>
            <h1 className="text-2xl font-bold text-ink">Usuários</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Organize quem pode entrar, acompanhar e operar dentro do nucon com uma visão mais clara sobre perfis, situação e histórico recente.
            </p>
          </div>
        </div>
        <Button
          className="rounded-2xl"
          onClick={() => {
            setSelectedUser(null);
            setIsOpen(true);
          }}
        >
          Novo usuário
        </Button>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-white/80 bg-white/92">
          <p className="text-sm text-slate-500">Pessoas com acesso</p>
          <p className="mt-2 text-3xl font-black text-ink">{counters.total}</p>
        </Card>
        <Card className="border-emerald-100 bg-emerald-50/80">
          <p className="text-sm text-emerald-700">Acessos ativos</p>
          <p className="mt-2 text-3xl font-black text-emerald-700">{counters.active}</p>
        </Card>
        <Card className="border-amber-100 bg-amber-50/80">
          <p className="text-sm text-amber-700">Pendências de liberação</p>
          <p className="mt-2 text-3xl font-black text-amber-700">{counters.pending}</p>
        </Card>
        <Card className="border-slate-200 bg-slate-50/90">
          <p className="text-sm text-slate-500">Acessos inativos</p>
          <p className="mt-2 text-3xl font-black text-slate-600">{counters.inactive}</p>
        </Card>
      </section>

      <Card className="bg-white/92">
        <div className="grid gap-3 xl:grid-cols-[1fr_220px_240px]">
          <Input
            label="Buscar pessoa"
            placeholder="Procure por nome ou e-mail"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Situação
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING')
              }
            >
              <option value="ALL">Todas</option>
              <option value="ACTIVE">Ativos</option>
              <option value="INACTIVE">Inativos</option>
              <option value="PENDING">Pendentes</option>
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Perfil
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="ALL">Todos os perfis</option>
              {roleOptions.map((roleName) => (
                <option key={roleName} value={roleName}>
                  {roleName}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <Card className="overflow-hidden border-white/80 bg-white/92 p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Pessoa</th>
                <th className="px-4 py-3 font-medium">Perfis</th>
                <th className="px-4 py-3 font-medium">Situação</th>
                <th className="px-4 py-3 font-medium">Último acesso</th>
                <th className="px-4 py-3 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-ink">{user.name}</p>
                    <p className="mt-1 text-slate-600">{user.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                      <span>
                        {user.birthDate && getAgeFromDate(user.birthDate) !== null
                          ? `${getAgeFromDate(user.birthDate)} anos`
                          : 'Idade não informada'}
                      </span>
                      <span>•</span>
                      <span>
                        {user.incomeRange
                          ? INCOME_RANGE_LABELS[user.incomeRange]
                          : 'Renda não informada'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    <div className="flex flex-wrap gap-2">
                      {user.roles.map((role) => (
                        <span
                          key={role.id}
                          className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                        >
                          {role.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        user.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : user.status === 'INACTIVE'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {USER_STATUS_LABELS[user.status]}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    <p>{formatDateTime(user.lastLoginAt)}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Atualizado em {formatDateTime(user.updatedAt)}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setSelectedUser(user);
                          setIsOpen(true);
                        }}
                      >
                        Ajustar
                      </Button>
                      <Button variant="ghost" onClick={() => setUserToDelete(user)}>
                        Excluir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!users.length ? (
          <div className="px-6 py-8 text-sm text-slate-500">
            {(data?.data?.length ?? 0) > 0
              ? 'Nenhuma pessoa combina com os filtros escolhidos agora.'
              : 'Ainda não há usuários cadastrados além do acesso inicial.'}
          </div>
        ) : null}
      </Card>

      <UserDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        user={selectedUser}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir acesso"
        description={
          userToDelete
            ? `Você está prestes a excluir o acesso de ${userToDelete.name}. Essa ação não poderá ser desfeita.`
            : ''
        }
        isLoading={isDeleting}
        isOpen={Boolean(userToDelete)}
        title="Excluir usuário"
        tone="danger"
        onCancel={() => setUserToDelete(null)}
        onConfirm={() => {
          void handleDeleteUser();
        }}
      />
    </div>
  );
}
