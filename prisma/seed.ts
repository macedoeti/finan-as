import {
  AssetType,
  FamilyRelationship,
  FinancialAccountType,
  FinancialEntryDirection,
  FinancialEntryStatus,
  IncomeRange,
  PrismaClient,
  RecurrenceEndMode,
  RecurrenceIntervalUnit,
  UserStatus,
} from '@prisma/client';
import bcrypt from '../apps/api/node_modules/bcryptjs/index.js';
import { PERMISSION_DEFINITIONS, ROLE_DEFINITIONS } from '../packages/types/runtime.cjs';

const prisma = new PrismaClient();

const SYSTEM_CATEGORIES = [
  { code: 'income_salary', name: 'Salario', type: 'INCOME', color: '#127b4a', icon: 'wallet', sortOrder: 10 },
  { code: 'income_extra', name: 'Renda extra', type: 'INCOME', color: '#1f9d68', icon: 'sparkles', sortOrder: 20 },
  { code: 'expense_housing', name: 'Moradia', type: 'EXPENSE', color: '#b45309', icon: 'home', sortOrder: 10 },
  { code: 'expense_food', name: 'Alimentacao', type: 'EXPENSE', color: '#d97706', icon: 'utensils', sortOrder: 20 },
  { code: 'expense_transport', name: 'Transporte', type: 'EXPENSE', color: '#2563eb', icon: 'car', sortOrder: 30 },
  { code: 'expense_health', name: 'Saude', type: 'EXPENSE', color: '#dc2626', icon: 'heart-pulse', sortOrder: 40 },
  { code: 'expense_education', name: 'Educacao', type: 'EXPENSE', color: '#7c3aed', icon: 'graduation-cap', sortOrder: 50 },
  { code: 'expense_leisure', name: 'Lazer', type: 'EXPENSE', color: '#db2777', icon: 'music', sortOrder: 60 },
] as const;

type DemoUser = {
  id: string;
  name: string;
  email: string;
};

function atMonth(monthOffset: number, day: number) {
  const base = new Date();
  return new Date(base.getFullYear(), base.getMonth() + monthOffset, day, 10, 0, 0, 0);
}

function toDateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function buildMonthlyStory(index: number, totalMonths: number) {
  const progress = index / Math.max(totalMonths - 1, 1);
  const cycle = (index % 12) + 1;
  const yearlyLift = Math.floor(index / 12) * 180;
  const seasonalFood = cycle === 12 ? 180 : cycle === 1 ? 120 : cycle === 7 ? 90 : 0;
  const seasonalLeisure = cycle === 1 || cycle === 7 ? 320 : cycle === 12 ? 240 : 0;
  const healthSpike = cycle === 3 || cycle === 9 ? 120 : 0;
  const schoolAdjustment = cycle === 2 ? 180 : 0;

  const salary = Math.round(5200 + progress * 2800 + yearlyLift);
  const extra =
    cycle === 12
      ? Math.round(salary * 0.45)
      : cycle === 6
        ? 900
        : cycle === 11
          ? 1250
          : cycle % 4 === 0
            ? 450
            : 150;

  return {
    salary,
    extra,
    housing: Math.round(1450 + progress * 700 + (cycle === 1 ? 40 : 0)),
    food: Math.round(760 + progress * 320 + seasonalFood),
    transport: Math.round(340 + progress * 180 + (cycle === 2 ? 40 : 0)),
    health: Math.round(180 + progress * 130 + healthSpike),
    education: Math.round(620 + progress * 260 + schoolAdjustment),
    leisure: Math.round(260 + progress * 180 + seasonalLeisure),
  };
}

async function ensureAccount(userId: string, name: string, data: {
  type: FinancialAccountType;
  institution: string;
  initialBalance: number;
  color: string;
}) {
  const existing = await prisma.financialAccount.findFirst({
    where: { userId, name },
  });

  if (existing) {
    return existing;
  }

  return prisma.financialAccount.create({
    data: {
      userId,
      name,
      type: data.type,
      institution: data.institution,
      initialBalance: data.initialBalance,
      color: data.color,
      isActive: true,
    },
  });
}

async function seedDemoFinancialLife(user: DemoUser) {
  const [assetCount, familyCount, recurrenceCount] = await Promise.all([
    prisma.asset.count({ where: { userId: user.id } }),
    prisma.familyMember.count({ where: { userId: user.id } }),
    prisma.financialRecurrence.count({ where: { userId: user.id } }),
  ]);

  const categories = await prisma.financialCategory.findMany({
    where: {
      code: {
        in: SYSTEM_CATEGORIES.map((item) => item.code),
      },
    },
  });

  const categoryMap = new Map(categories.map((category) => [category.code, category]));
  const categoryByCode = (code: (typeof SYSTEM_CATEGORIES)[number]['code']) => {
    const category = categoryMap.get(code);
    if (!category) {
      throw new Error(`Categoria obrigatória não encontrada no seed: ${code}`);
    }
    return category;
  };

  const [mainAccount, reserveAccount, walletAccount] = await Promise.all([
    ensureAccount(user.id, 'Conta principal', {
      type: FinancialAccountType.CHECKING,
      institution: 'Banco Horizonte',
      initialBalance: 4200,
      color: '#14213d',
    }),
    ensureAccount(user.id, 'Reserva de segurança', {
      type: FinancialAccountType.SAVINGS,
      institution: 'Banco Horizonte',
      initialBalance: 18000,
      color: '#127b4a',
    }),
    ensureAccount(user.id, 'Dinheiro do dia a dia', {
      type: FinancialAccountType.CASH,
      institution: 'Uso pessoal',
      initialBalance: 600,
      color: '#d97706',
    }),
  ]);

  const demoEntryKeys = new Set(
    (
      await prisma.financialEntry.findMany({
        where: {
          userId: user.id,
          notes: 'Dado demonstrativo do nucon',
        },
        select: {
          title: true,
          transactionDate: true,
          accountId: true,
        },
      })
    ).map((item) => `${item.title}|${toDateKey(item.transactionDate)}|${item.accountId}`),
  );

  const pendingEntries: Array<{
    userId: string;
    direction: FinancialEntryDirection;
    title: string;
    description: string;
    amount: number;
    transactionDate: Date;
    competencyDate: Date;
    status: FinancialEntryStatus;
    accountId: string;
    categoryId: string;
    notes: string;
  }> = [];

  const totalMonths = 60;
  for (let index = 0; index < totalMonths; index += 1) {
    const monthOffset = index - (totalMonths - 1);
    const story = buildMonthlyStory(index, totalMonths);
    const rows = [
      {
        title: 'Salário principal',
        description: 'Entrada fixa mensal',
        amount: story.salary,
        transactionDate: atMonth(monthOffset, 5),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.INCOME,
        accountId: mainAccount.id,
        categoryId: categoryByCode('income_salary').id,
      },
      {
        title: 'Projetos e renda extra',
        description: 'Receitas adicionais do período',
        amount: story.extra,
        transactionDate: atMonth(monthOffset, 18),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.INCOME,
        accountId: reserveAccount.id,
        categoryId: categoryByCode('income_extra').id,
      },
      {
        title: 'Moradia',
        description: 'Custos fixos de casa',
        amount: story.housing,
        transactionDate: atMonth(monthOffset, 8),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.EXPENSE,
        accountId: mainAccount.id,
        categoryId: categoryByCode('expense_housing').id,
      },
      {
        title: 'Mercado e alimentação',
        description: 'Compras mensais e refeições',
        amount: story.food,
        transactionDate: atMonth(monthOffset, 12),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.EXPENSE,
        accountId: mainAccount.id,
        categoryId: categoryByCode('expense_food').id,
      },
      {
        title: 'Mobilidade',
        description: 'Combustível, app e deslocamentos',
        amount: story.transport,
        transactionDate: atMonth(monthOffset, 16),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.EXPENSE,
        accountId: walletAccount.id,
        categoryId: categoryByCode('expense_transport').id,
      },
      {
        title: 'Saúde e cuidado',
        description: 'Farmácia, consulta e prevenção',
        amount: story.health,
        transactionDate: atMonth(monthOffset, 20),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.EXPENSE,
        accountId: mainAccount.id,
        categoryId: categoryByCode('expense_health').id,
      },
      {
        title: 'Educação da família',
        description: 'Investimento em estudo e rotina dos filhos',
        amount: story.education,
        transactionDate: atMonth(monthOffset, 10),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.EXPENSE,
        accountId: mainAccount.id,
        categoryId: categoryByCode('expense_education').id,
      },
      {
        title: 'Lazer e descanso',
        description: 'Momentos de respiro e vida social',
        amount: story.leisure,
        transactionDate: atMonth(monthOffset, 24),
        competencyDate: atMonth(monthOffset, 1),
        direction: FinancialEntryDirection.EXPENSE,
        accountId: walletAccount.id,
        categoryId: categoryByCode('expense_leisure').id,
      },
    ];

    for (const row of rows) {
      const key = `${row.title}|${toDateKey(row.transactionDate)}|${row.accountId}`;
      if (demoEntryKeys.has(key)) {
        continue;
      }

      pendingEntries.push({
        userId: user.id,
        direction: row.direction,
        title: row.title,
        description: row.description,
        amount: row.amount,
        transactionDate: row.transactionDate,
        competencyDate: row.competencyDate,
        status: FinancialEntryStatus.REALIZED,
        accountId: row.accountId,
        categoryId: row.categoryId,
        notes: 'Dado demonstrativo do nucon',
      });
    }
  }

  if (pendingEntries.length) {
    await prisma.financialEntry.createMany({ data: pendingEntries });
  }

  const plannedTripDate = atMonth(0, 28);
  const plannedTripExists = await prisma.financialEntry.findFirst({
    where: {
      userId: user.id,
      title: 'Viagem em família',
      transactionDate: plannedTripDate,
      notes: 'Dado demonstrativo do nucon',
    },
  });

  if (!plannedTripExists) {
    await prisma.financialEntry.create({
      data: {
        userId: user.id,
        direction: FinancialEntryDirection.EXPENSE,
        title: 'Viagem em família',
        description: 'Planejamento do próximo ciclo',
        amount: 2800,
        transactionDate: plannedTripDate,
        competencyDate: atMonth(0, 1),
        status: FinancialEntryStatus.PLANNED,
        accountId: mainAccount.id,
        categoryId: categoryByCode('expense_leisure').id,
        notes: 'Dado demonstrativo do nucon',
      },
    });
  }

  if (recurrenceCount === 0) {
    await prisma.financialRecurrence.createMany({
      data: [
        {
          userId: user.id,
          direction: FinancialEntryDirection.EXPENSE,
          title: 'Escola da Helena',
          description: 'Compromisso fixo mensal',
          amount: 950,
          startDate: atMonth(0, 6),
          intervalValue: 1,
          intervalUnit: RecurrenceIntervalUnit.MONTH,
          endMode: RecurrenceEndMode.NEVER,
          generatedCount: 0,
          nextOccurrenceDate: atMonth(1, 6),
          status: FinancialEntryStatus.PLANNED,
          accountId: mainAccount.id,
          categoryId: categoryByCode('expense_education').id,
          notes: 'Dado demonstrativo do nucon',
          isActive: true,
        },
        {
          userId: user.id,
          direction: FinancialEntryDirection.EXPENSE,
          title: 'Plano de saúde da família',
          description: 'Compromisso recorrente essencial',
          amount: 620,
          startDate: atMonth(0, 12),
          intervalValue: 1,
          intervalUnit: RecurrenceIntervalUnit.MONTH,
          endMode: RecurrenceEndMode.NEVER,
          generatedCount: 0,
          nextOccurrenceDate: atMonth(1, 12),
          status: FinancialEntryStatus.PLANNED,
          accountId: mainAccount.id,
          categoryId: categoryByCode('expense_health').id,
          notes: 'Dado demonstrativo do nucon',
          isActive: true,
        },
      ],
    });
  }

  if (assetCount === 0) {
    await prisma.asset.createMany({
      data: [
        {
          userId: user.id,
          name: 'Apartamento residencial',
          type: AssetType.REAL_ESTATE,
          currentValue: 420000,
          acquisitionDate: new Date(2018, 7, 14),
          ownerName: user.name,
          notes: 'Dado demonstrativo do nucon',
          isActive: true,
        },
        {
          userId: user.id,
          name: 'Reserva de emergência',
          type: AssetType.INVESTMENT,
          currentValue: 38000,
          acquisitionDate: new Date(2022, 2, 5),
          ownerName: user.name,
          notes: 'Dado demonstrativo do nucon',
          isActive: true,
        },
        {
          userId: user.id,
          name: 'Carro da família',
          type: AssetType.VEHICLE,
          currentValue: 72000,
          acquisitionDate: new Date(2021, 10, 9),
          ownerName: user.name,
          notes: 'Dado demonstrativo do nucon',
          isActive: true,
        },
        {
          userId: user.id,
          name: 'Equipamentos de trabalho',
          type: AssetType.MOVABLE,
          currentValue: 14500,
          acquisitionDate: new Date(2023, 4, 20),
          ownerName: user.name,
          notes: 'Dado demonstrativo do nucon',
          isActive: true,
        },
      ],
    });
  }

  if (familyCount === 0) {
    await prisma.familyMember.createMany({
      data: [
        {
          userId: user.id,
          name: 'Helena',
          relationship: FamilyRelationship.CHILD,
          birthDate: new Date(2015, 5, 11),
          isDependent: true,
          livesWithUser: true,
          paysPension: false,
          estimatedMonthlyCost: 1400,
          notes: 'Dado demonstrativo do nucon',
        },
        {
          userId: user.id,
          name: 'Arthur',
          relationship: FamilyRelationship.CHILD,
          birthDate: new Date(2019, 1, 8),
          isDependent: true,
          livesWithUser: true,
          paysPension: false,
          estimatedMonthlyCost: 980,
          notes: 'Dado demonstrativo do nucon',
        },
        {
          userId: user.id,
          name: 'Lucas',
          relationship: FamilyRelationship.DEPENDENT,
          birthDate: new Date(2012, 8, 3),
          isDependent: true,
          livesWithUser: false,
          paysPension: true,
          pensionAmount: 650,
          pensionDay: 7,
          pensionAccountId: mainAccount.id,
          autoCreatePensionExpense: false,
          estimatedMonthlyCost: 0,
          notes: 'Dado demonstrativo do nucon',
        },
      ],
    });
  }
}

async function main() {
  await prisma.permission.createMany({
    data: PERMISSION_DEFINITIONS,
    skipDuplicates: true,
  });

  for (const role of ROLE_DEFINITIONS) {
    const createdRole = await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: {
        name: role.name,
        description: role.description,
      },
    });

    const permissionRecords = await prisma.permission.findMany({
      where: {
        code: { in: role.permissions },
      },
    });

    await prisma.rolePermission.deleteMany({
      where: { roleId: createdRole.id },
    });

    await prisma.rolePermission.createMany({
      data: permissionRecords.map((permission) => ({
        roleId: createdRole.id,
        permissionId: permission.id,
      })),
      skipDuplicates: true,
    });
  }

  const passwordHash = await bcrypt.hash('Admin@12345', 12);
  const superAdminRole = await prisma.role.findUniqueOrThrow({
    where: { name: 'Super Admin' },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {
      name: 'Super Admin',
      passwordHash,
      status: UserStatus.ACTIVE,
      birthDate: new Date(1988, 4, 12),
      incomeRange: IncomeRange.FROM_5000_TO_10000,
    },
    create: {
      name: 'Super Admin',
      email: 'admin@example.com',
      passwordHash,
      status: UserStatus.ACTIVE,
      phone: '+55 11 99999-0000',
      birthDate: new Date(1988, 4, 12),
      incomeRange: IncomeRange.FROM_5000_TO_10000,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: superAdminRole.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: superAdminRole.id,
    },
  });

  for (const category of SYSTEM_CATEGORIES) {
    await prisma.financialCategory.upsert({
      where: { code: category.code },
      update: {
        name: category.name,
        type: category.type,
        color: category.color,
        icon: category.icon,
        sortOrder: category.sortOrder,
        isSystem: true,
        isActive: true,
      },
      create: {
        code: category.code,
        name: category.name,
        type: category.type,
        color: category.color,
        icon: category.icon,
        sortOrder: category.sortOrder,
        isSystem: true,
        isActive: true,
      },
    });
  }

  const activeUsers = await prisma.user.findMany({
    where: { status: UserStatus.ACTIVE },
    select: { id: true, name: true, email: true },
  });

  for (const user of activeUsers) {
    const entryCount = await prisma.financialEntry.count({ where: { userId: user.id } });
    if (user.email === 'admin@example.com' || entryCount === 0) {
      await seedDemoFinancialLife(user);
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
