'use client';

import type {
  AccessRequestStatus,
  AssetType,
  FamilyRelationship,
  IncomeRange,
  PermissionCode,
  FinancialAccountSummary,
  FinancialCategorySummary,
  FinancialEntrySummary,
  FinancialRecurrenceSummary,
  UserStatus,
} from '@acme/types';

export const ACCOUNT_TYPE_LABELS: Record<FinancialAccountSummary['type'], string> = {
  CHECKING: 'Conta corrente',
  SAVINGS: 'Poupança',
  CASH: 'Dinheiro em mãos',
  DIGITAL_WALLET: 'Conta digital',
  INVESTMENT: 'Investimento',
};

export const CATEGORY_TYPE_LABELS: Record<FinancialCategorySummary['type'], string> = {
  INCOME: 'Receita',
  EXPENSE: 'Despesa',
};

export const ENTRY_STATUS_LABELS: Record<FinancialEntrySummary['status'], string> = {
  PLANNED: 'Previsto',
  REALIZED: 'Realizado',
  CANCELED: 'Cancelado',
};

export const RECURRENCE_UNIT_LABELS: Record<FinancialRecurrenceSummary['intervalUnit'], string> = {
  DAY: 'dia',
  WEEK: 'semana',
  MONTH: 'mês',
  YEAR: 'ano',
};

export const RECURRENCE_END_MODE_LABELS: Record<FinancialRecurrenceSummary['endMode'], string> = {
  NEVER: 'Sem data final',
  UNTIL_DATE: 'Até uma data',
  AFTER_OCCURRENCES: 'Por quantidade de repetições',
};

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  MOVABLE: 'Bem móvel',
  REAL_ESTATE: 'Imóvel',
  VEHICLE: 'Veículo',
  INVESTMENT: 'Investimento',
  OTHER: 'Outro patrimônio',
};

export const FAMILY_RELATIONSHIP_LABELS: Record<FamilyRelationship, string> = {
  CHILD: 'Filho(a)',
  SPOUSE: 'Cônjuge',
  PARENT: 'Pai ou mãe',
  SIBLING: 'Irmão ou irmã',
  DEPENDENT: 'Dependente',
  OTHER: 'Outro vínculo',
};

export const INCOME_RANGE_LABELS: Record<IncomeRange, string> = {
  UP_TO_1000: 'Até R$ 1.000',
  FROM_1000_TO_5000: 'Entre R$ 1.000 e R$ 5.000',
  FROM_5000_TO_10000: 'Entre R$ 5.000 e R$ 10.000',
  FROM_10000_TO_20000: 'Entre R$ 10.000 e R$ 20.000',
  ABOVE_20000: 'Acima de R$ 20.000',
};

export const ACCESS_REQUEST_STATUS_LABELS: Record<AccessRequestStatus, string> = {
  PENDING: 'Em análise',
  APPROVED: 'Aprovada',
  REJECTED: 'Recusada',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Ativo',
  INACTIVE: 'Inativo',
  PENDING: 'Pendente',
};

const AUDIT_ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Entrada no sistema',
  'auth.logout': 'Saída do sistema',
  'auth.refresh': 'Renovação de sessão',
  'auth.login.failed': 'Tentativa de entrada sem sucesso',
  'auth.login.blocked': 'Entrada bloqueada',
  'auth.password.changed': 'Troca de senha',
  'user.create': 'Criação de usuário',
  'user.update': 'Atualização de usuário',
  'user.delete': 'Exclusão de usuário',
  'role.create': 'Criação de perfil',
  'role.update': 'Atualização de perfil',
  'role.delete': 'Exclusão de perfil',
  'permission.create': 'Criação de permissão',
  'permission.update': 'Atualização de permissão',
  'permission.delete': 'Exclusão de permissão',
  'access-request.create': 'Novo pedido de acesso',
  'access-request.approved': 'Pedido de acesso aprovado',
  'access-request.rejected': 'Pedido de acesso recusado',
  'asset.create': 'Cadastro de patrimônio',
  'asset.update': 'Atualização de patrimônio',
  'asset.delete': 'Remoção de patrimônio',
  'family-member.create': 'Cadastro de vínculo familiar',
  'family-member.update': 'Atualização de vínculo familiar',
  'family-member.delete': 'Remoção de vínculo familiar',
  'financial-recurrence.create': 'Criação de recorrência',
  'financial-recurrence.update': 'Atualização de recorrência',
  'financial-recurrence.delete': 'Exclusão de recorrência',
  'settings.email.test': 'Teste do canal de e-mail',
};

const AUDIT_ENTITY_LABELS: Record<string, string> = {
  session: 'Sessão',
  user: 'Usuário',
  users: 'Usuários',
  roles: 'Perfis',
  permissions: 'Permissões',
  access_requests: 'Solicitações de acesso',
  assets: 'Patrimônio',
  family_members: 'Família',
  financial_recurrences: 'Recorrências',
  settings: 'Configurações',
};

const PERMISSION_AREA_LABELS: Record<string, string> = {
  user: 'Usuários',
  role: 'Perfis',
  permission: 'Permissões',
  dashboard: 'Painel',
  audit: 'Auditoria',
  account: 'Contas',
  category: 'Categorias',
  entry: 'Lançamentos',
  recurrence: 'Recorrências',
  asset: 'Patrimônio',
  family: 'Família',
  'access-request': 'Solicitações de acesso',
};

export const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function formatPercentage(value: number) {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatCurrencyInput(value: string) {
  const digits = value.replace(/\D/g, '');

  if (!digits) {
    return '';
  }

  const amount = Number(digits) / 100;
  return currencyFormatter.format(amount);
}

export function parseCurrencyInput(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) / 100 : 0;
}

export function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function formatCpf(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

export function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);

  if (digits.length <= 10) {
    return digits
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }

  return digits
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

export function getAuditActionLabel(action: string) {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function getAuditEntityLabel(entity: string) {
  return AUDIT_ENTITY_LABELS[entity] ?? entity;
}

export function getPermissionAreaLabel(code: PermissionCode) {
  const [rawArea] = code.split(':');
  return (rawArea && PERMISSION_AREA_LABELS[rawArea]) || 'Outros';
}

export function describeRecurrence(intervalValue: number, intervalUnit: FinancialRecurrenceSummary['intervalUnit']) {
  const unitLabel = RECURRENCE_UNIT_LABELS[intervalUnit];
  if (intervalValue === 1) {
    return `A cada ${unitLabel}`;
  }

  return `A cada ${intervalValue} ${unitLabel}s`;
}

export function getAgeFromDate(value: string | null) {
  if (!value) {
    return null;
  }

  const birthDate = new Date(value);
  if (Number.isNaN(birthDate.getTime())) {
    return null;
  }

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}
