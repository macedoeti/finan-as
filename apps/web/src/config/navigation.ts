import type { PermissionCode } from '@acme/types';

export const navigationItems: Array<{
  href: string;
  label: string;
  group: 'overview' | 'routine' | 'life' | 'management';
  icon: string;
  permission?: PermissionCode;
  hidden?: boolean;
}> = [
  { href: '/app/dashboard', label: 'Painel', group: 'overview', icon: '◉', permission: 'dashboard:view' },
  { href: '/app/analytics', label: 'BI e analytics', group: 'overview', icon: '▦', permission: 'dashboard:view' },
  { href: '/app/income', label: 'Receitas', group: 'routine', icon: '↗', permission: 'entry:read' },
  { href: '/app/expenses', label: 'Despesas', group: 'routine', icon: '↘', permission: 'entry:read' },
  { href: '/app/recurrences', label: 'Recorrências', group: 'routine', icon: '⟳', permission: 'recurrence:read' },
  { href: '/app/accounts', label: 'Contas', group: 'routine', icon: '◌', permission: 'account:read' },
  { href: '/app/categories', label: 'Categorias', group: 'routine', icon: '◇', permission: 'category:read' },
  { href: '/app/assets', label: 'Patrimônio', group: 'life', icon: '◆', permission: 'asset:read' },
  { href: '/app/family', label: 'Família', group: 'life', icon: '♡', permission: 'family:read' },
  { href: '/app/reports', label: 'Relatórios', group: 'life', icon: '▣', permission: 'dashboard:view' },
  { href: '/app/access-requests', label: 'Solicitações', group: 'management', icon: '✦', permission: 'access-request:manage' },
  { href: '/app/users', label: 'Usuários', group: 'management', icon: '•', permission: 'user:read' },
  { href: '/app/roles', label: 'Perfis', group: 'management', icon: '◍', permission: 'role:manage' },
  { href: '/app/permissions', label: 'Permissões', group: 'management', icon: '⌘', permission: 'permission:manage' },
  { href: '/app/audit-logs', label: 'Auditoria', group: 'management', icon: '≋', permission: 'audit:view' },
  { href: '/app/settings', label: 'Configurações', group: 'management', icon: '⚙' },
  { href: '/app/unauthorized', label: 'Sem acesso', group: 'management', icon: '!', hidden: true },
];
