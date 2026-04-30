export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING';
export type AccessRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export const PERMISSION_DEFINITIONS = [
  { code: 'user:create', description: 'Criar usuarios' },
  { code: 'user:read', description: 'Visualizar usuarios' },
  { code: 'user:update', description: 'Atualizar usuarios' },
  { code: 'user:delete', description: 'Excluir usuarios' },
  { code: 'role:manage', description: 'Gerenciar perfis de acesso' },
  { code: 'permission:manage', description: 'Gerenciar regras de acesso' },
  { code: 'dashboard:view', description: 'Acessar dashboard' },
  { code: 'audit:view', description: 'Visualizar auditoria' },
  { code: 'account:read', description: 'Visualizar contas financeiras' },
  { code: 'account:manage', description: 'Gerenciar contas financeiras' },
  { code: 'category:read', description: 'Visualizar categorias financeiras' },
  { code: 'category:manage', description: 'Gerenciar categorias financeiras' },
  { code: 'entry:create', description: 'Criar lancamentos financeiros' },
  { code: 'entry:read', description: 'Visualizar lancamentos financeiros' },
  { code: 'entry:update', description: 'Atualizar lancamentos financeiros' },
  { code: 'entry:delete', description: 'Excluir lancamentos financeiros' },
  { code: 'recurrence:read', description: 'Visualizar recorrencias financeiras' },
  { code: 'recurrence:manage', description: 'Gerenciar recorrencias financeiras' },
  { code: 'asset:read', description: 'Visualizar patrimonio' },
  { code: 'asset:manage', description: 'Gerenciar patrimonio' },
  { code: 'family:read', description: 'Visualizar familia e dependentes' },
  { code: 'family:manage', description: 'Gerenciar familia e dependentes' },
  { code: 'access-request:manage', description: 'Gerenciar solicitacoes de acesso' },
] as const;

export type KnownPermissionCode = (typeof PERMISSION_DEFINITIONS)[number]['code'];
export type PermissionCode = KnownPermissionCode | (string & {});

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
      'account:read',
      'account:manage',
      'category:read',
      'category:manage',
      'entry:create',
      'entry:read',
      'entry:update',
      'entry:delete',
      'recurrence:read',
      'recurrence:manage',
      'asset:read',
      'asset:manage',
      'family:read',
      'family:manage',
      'access-request:manage',
    ],
  },
  {
    name: 'Gestor',
    description: 'Gestao e acompanhamento',
    permissions: [
      'user:read',
      'dashboard:view',
      'account:read',
      'category:read',
      'entry:read',
      'recurrence:read',
      'asset:read',
      'family:read',
    ],
  },
  {
    name: 'Operador',
    description: 'Operacao do dia a dia',
    permissions: [
      'user:read',
      'user:update',
      'dashboard:view',
      'account:read',
      'category:read',
      'entry:create',
      'entry:read',
      'entry:update',
      'recurrence:read',
      'recurrence:manage',
      'asset:read',
      'asset:manage',
      'family:read',
      'family:manage',
    ],
  },
  {
    name: 'Visualizador',
    description: 'Consulta sem alteracoes',
    permissions: [
      'user:read',
      'dashboard:view',
      'account:read',
      'category:read',
      'entry:read',
      'recurrence:read',
      'asset:read',
      'family:read',
    ],
  },
] satisfies Array<{
  name: string;
  description: string;
  permissions: PermissionCode[];
}>;

export type FinancialAccountType =
  | 'CHECKING'
  | 'SAVINGS'
  | 'CASH'
  | 'DIGITAL_WALLET'
  | 'INVESTMENT';

export type FinancialCategoryType = 'INCOME' | 'EXPENSE';

export type FinancialEntryDirection = 'INCOME' | 'EXPENSE';

export type FinancialEntryStatus = 'PLANNED' | 'REALIZED' | 'CANCELED';
export type RecurrenceIntervalUnit = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';
export type RecurrenceEndMode = 'NEVER' | 'UNTIL_DATE' | 'AFTER_OCCURRENCES';
export type AssetType = 'MOVABLE' | 'REAL_ESTATE' | 'VEHICLE' | 'INVESTMENT' | 'OTHER';
export type FamilyRelationship =
  | 'CHILD'
  | 'SPOUSE'
  | 'PARENT'
  | 'SIBLING'
  | 'DEPENDENT'
  | 'OTHER';
export type IncomeRange =
  | 'UP_TO_1000'
  | 'FROM_1000_TO_5000'
  | 'FROM_5000_TO_10000'
  | 'FROM_10000_TO_20000'
  | 'ABOVE_20000';

export interface RoleSummary {
  id: string;
  name: string;
  description: string;
  permissions: PermissionCode[];
  isCore: boolean;
}

export interface PermissionSummary {
  id: string;
  code: PermissionCode;
  description: string;
  isCore: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  birthDate: string | null;
  incomeRange: IncomeRange | null;
  status: UserStatus;
  requiresPasswordChange: boolean;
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

export interface FinancialAccountSummary {
  id: string;
  name: string;
  type: FinancialAccountType;
  institution: string | null;
  initialBalance: number;
  color: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialCategorySummary {
  id: string;
  code: string | null;
  name: string;
  type: FinancialCategoryType;
  icon: string | null;
  color: string | null;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialEntrySummary {
  id: string;
  direction: FinancialEntryDirection;
  title: string;
  description: string | null;
  amount: number;
  transactionDate: string;
  competencyDate: string;
  status: FinancialEntryStatus;
  notes: string | null;
  recurrence: {
    id: string;
    intervalValue: number;
    intervalUnit: RecurrenceIntervalUnit;
    endMode: RecurrenceEndMode;
    isActive: boolean;
    occurrenceIndex: number | null;
  } | null;
  createdAt: string;
  updatedAt: string;
  account: FinancialAccountSummary;
  category: FinancialCategorySummary;
}

export interface FinancialRecurrenceSummary {
  id: string;
  direction: FinancialEntryDirection;
  title: string;
  description: string | null;
  amount: number;
  startDate: string;
  intervalValue: number;
  intervalUnit: RecurrenceIntervalUnit;
  endMode: RecurrenceEndMode;
  endDate: string | null;
  occurrenceLimit: number | null;
  generatedCount: number;
  nextOccurrenceDate: string;
  status: FinancialEntryStatus;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  account: FinancialAccountSummary;
  category: FinancialCategorySummary;
}

export interface AssetSummary {
  id: string;
  name: string;
  type: AssetType;
  currentValue: number;
  acquisitionDate: string | null;
  ownerName: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FamilyMemberSummary {
  id: string;
  name: string;
  relationship: FamilyRelationship;
  birthDate: string | null;
  isDependent: boolean;
  livesWithUser: boolean;
  paysPension: boolean;
  pensionAmount: number | null;
  pensionDay: number | null;
  pensionAccountId: string | null;
  autoCreatePensionExpense: boolean;
  pensionRecurrenceId: string | null;
  estimatedMonthlyCost: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccessRequestSummary {
  id: string;
  name: string;
  phone: string;
  cpf: string;
  birthDate: string | null;
  incomeRange: IncomeRange | null;
  howDidKnow: string;
  status: AccessRequestStatus;
  reviewedAt: string | null;
  reviewerName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsOverview {
  availableYears: number[];
  period: {
    label: string;
    month: number;
    year: number;
    months: number;
    selectedYear: number;
  };
  headline: {
    currentIncome: number;
    currentExpense: number;
    currentNet: number;
    previousNet: number;
    netDelta: number;
    savingsRate: number;
  };
  monthlyTrend: Array<{
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
  yearTrend: Array<{
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
  yearlyComparison: {
    currentYear: number;
    previousYear: number;
    currentIncome: number;
    currentExpense: number;
    currentNet: number;
    previousIncome: number;
    previousExpense: number;
    previousNet: number;
    netDelta: number;
    netGrowthRate: number;
  };
  historicalYears: Array<{
    year: number;
    income: number;
    expense: number;
    net: number;
  }>;
  expenseBreakdown: Array<{
    categoryId: string;
    categoryName: string;
    color: string | null;
    amount: number;
    share: number;
  }>;
  patrimonyByType: Array<{
    type: AssetType;
    label: string;
    amount: number;
    share: number;
  }>;
  accountDistribution: Array<{
    accountId: string;
    accountName: string;
    estimatedBalance: number;
  }>;
  recurringCommitments: Array<{
    id: string;
    title: string;
    amount: number;
    nextOccurrenceDate: string;
    intervalLabel: string;
    accountName: string;
    categoryName: string;
  }>;
  familyImpact: {
    dependentCount: number;
    peopleCount: number;
    monthlySupport: number;
    pensionCount: number;
  };
  profile: {
    age: number | null;
    ageBand: string;
    incomeRange: IncomeRange | null;
    incomeLabel: string;
  };
  comparison: {
    cohortLabel: string;
    sampleSize: number;
    averageMonthlyIncome: number;
    averageMonthlyExpense: number;
    averageMonthlyNet: number;
    averageSavingsRate: number;
  };
  recommendations: Array<{
    id: string;
    title: string;
    description: string;
    tone: 'positive' | 'attention' | 'opportunity';
    priority: 'high' | 'medium' | 'low';
    tag: string;
  }>;
}
