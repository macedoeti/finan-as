import type { PermissionCode } from '@acme/types';

export const navigationItems: Array<{
  href: string;
  label: string;
  permission?: PermissionCode;
  hidden?: boolean;
}> = [
  { href: '/app/dashboard', label: 'Dashboard', permission: 'dashboard:view' },
  { href: '/app/users', label: 'Usuarios', permission: 'user:read' },
  { href: '/app/roles', label: 'Perfis', permission: 'role:manage' },
  { href: '/app/permissions', label: 'Permissoes', permission: 'permission:manage' },
  { href: '/app/audit-logs', label: 'Auditoria', permission: 'audit:view' },
  { href: '/app/settings', label: 'Configuracoes' },
  { href: '/app/unauthorized', label: 'Sem acesso', hidden: true },
];
