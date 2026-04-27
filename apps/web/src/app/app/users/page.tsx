'use client';

import { useState } from 'react';
import { Button, Card } from '@acme/ui';
import { formatDateTime } from '@acme/utils';
import { UserDrawer } from '@/components/users/user-drawer';
import { useUsers } from '@/hooks/use-users';
import type { UserSummary } from '@acme/types';

export default function UsersPage() {
  const { data, error, reload } = useUsers();
  const [selectedUser, setSelectedUser] = useState<UserSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Usuarios</h1>
          <p className="text-sm text-slate-500">Gerencie cadastro, perfis e status.</p>
        </div>
        <Button
          onClick={() => {
            setSelectedUser(null);
            setIsOpen(true);
          }}
        >
          Novo usuario
        </Button>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Perfis</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Ultimo login</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((user) => (
                <tr key={user.id} className="border-t border-slate-100">
                  <td className="px-4 py-4 font-semibold text-ink">{user.name}</td>
                  <td className="px-4 py-4 text-slate-600">{user.email}</td>
                  <td className="px-4 py-4 text-slate-600">
                    {user.roles.map((role) => role.name).join(', ')}
                  </td>
                  <td className="px-4 py-4 text-slate-600">{user.status}</td>
                  <td className="px-4 py-4 text-slate-600">
                    {formatDateTime(user.lastLoginAt)}
                  </td>
                  <td className="px-4 py-4">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setSelectedUser(user);
                        setIsOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
    </div>
  );
}
