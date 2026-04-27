export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING';

export const PERMISSION_DEFINITIONS = [
  { code: 'user:create', description: 'Criar usuarios' },
  { code: 'user:read', description: 'Visualizar usuarios' },
  { code: 'user:update', description: 'Atualizar usuarios' },
  { code: 'user:delete', description: 'Excluir usuarios' },
  { code: 'role:manage', description: 'Gerenciar perfis de acesso' },
  { code: 'permission:manage', description: 'Gerenciar regras de acesso' },
  { code: 'dashboard:view', description: 'Acessar dashboard' },
  { code: 'audit:view', description: 'Visualizar auditoria' },
] as const;

export type PermissionCode = (typeof PERMISSION_DEFINITIONS)[number]['code'];

export const ROLE_DEFINITIONS = [
  {
    name: 'Super Admin',
    description: 'Acesso total ao sistema',
    permissions: PERMISSION_DEFINITIONS.map((permission) => permission.code),
  },
  {
    name: 'Admin',
    description: 'Administracao operacional ampla',
    permissions: [
      'user:create',
      'user:read',
      'user:update',
      'dashboard:view',
      'audit:view',
    ],
  },
  {
    name: 'Gestor',
    description: 'Gestao e acompanhamento',
    permissions: ['user:read', 'dashboard:view'],
  },
  {
    name: 'Operador',
    description: 'Operacao do dia a dia',
    permissions: ['user:read', 'user:update', 'dashboard:view'],
  },
  {
    name: 'Visualizador',
    description: 'Consulta sem alteracoes',
    permissions: ['user:read', 'dashboard:view'],
  },
] satisfies Array<{
  name: string;
  description: string;
  permissions: PermissionCode[];
}>;

export interface RoleSummary {
  id: string;
  name: string;
  description: string;
  permissions: PermissionCode[];
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  lastLoginAt: string | null;
  roles: RoleSummary[];
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserSummary;
  permissions: PermissionCode[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
