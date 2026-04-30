import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FinancialEntryStatus,
  Prisma,
  RecurrenceEndMode,
  RecurrenceIntervalUnit,
} from '@prisma/client';
import type { Request } from 'express';
import type { FinancialRecurrenceSummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FinancialAccountsService } from '../financial-accounts/financial-accounts.service';
import { FinancialCategoriesService } from '../financial-categories/financial-categories.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';
import { CreateFinancialRecurrenceDto } from './dto/create-financial-recurrence.dto';
import { UpdateFinancialRecurrenceDto } from './dto/update-financial-recurrence.dto';
import { FinancialRecurrenceQueryDto } from './dto/financial-recurrence-query.dto';

@Injectable()
export class FinancialRecurrencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly financialAccountsService: FinancialAccountsService,
    private readonly financialCategoriesService: FinancialCategoriesService,
  ) {}

  async syncDueRecurrences(userId: string, horizon = this.buildDefaultHorizon()) {
    const recurrences = await this.prisma.financialRecurrence.findMany({
      where: {
        userId,
        isActive: true,
        nextOccurrenceDate: { lte: horizon },
      },
      orderBy: { nextOccurrenceDate: 'asc' },
    });

    for (const recurrence of recurrences) {
      await this.materializeRecurrence(recurrence.id, horizon);
    }
  }

  async findAll(userId: string, query: FinancialRecurrenceQueryDto) {
    await this.syncDueRecurrences(userId);

    const where: Prisma.FinancialRecurrenceWhereInput = {
      userId,
      direction: query.direction,
      isActive: query.isActive,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.financialRecurrence.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ isActive: 'desc' }, { nextOccurrenceDate: 'asc' }, { title: 'asc' }],
        include: {
          account: true,
          category: true,
        },
      }),
      this.prisma.financialRecurrence.count({ where }),
    ]);

    return {
      data: items.map((item) => this.toSummary(item)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async create(dto: CreateFinancialRecurrenceDto, userId: string, req: Request) {
    await this.validateReferences(dto.accountId, dto.categoryId, userId);
    this.validateEndRules(dto.endMode ?? RecurrenceEndMode.NEVER, dto.endDate, dto.occurrenceLimit);

    const created = await this.prisma.financialRecurrence.create({
      data: {
        userId,
        direction: dto.direction,
        title: dto.title,
        description: dto.description,
        amount: this.toDecimal(dto.amount),
        startDate: new Date(dto.startDate),
        intervalValue: dto.intervalValue ?? 1,
        intervalUnit: dto.intervalUnit,
        endMode: dto.endMode ?? RecurrenceEndMode.NEVER,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        occurrenceLimit: dto.occurrenceLimit,
        generatedCount: 0,
        nextOccurrenceDate: new Date(dto.startDate),
        status: dto.status ?? FinancialEntryStatus.PLANNED,
        accountId: dto.accountId,
        categoryId: dto.categoryId,
        notes: dto.notes,
        isActive: dto.isActive ?? true,
      },
      include: {
        account: true,
        category: true,
      },
    });

    await this.materializeRecurrence(created.id);

    const reloaded = await this.prisma.financialRecurrence.findUniqueOrThrow({
      where: { id: created.id },
      include: { account: true, category: true },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-recurrence.create',
      entity: 'financial_recurrences',
      entityId: reloaded.id,
      newValues: this.toSummary(reloaded) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(reloaded);
  }

  async update(id: string, dto: UpdateFinancialRecurrenceDto, userId: string, req: Request) {
    const existing = await this.prisma.financialRecurrence.findFirst({
      where: { id, userId },
      include: { account: true, category: true },
    });

    if (!existing) {
      throw new NotFoundException('Recorrência financeira não encontrada.');
    }

    if (dto.accountId || dto.categoryId) {
      await this.validateReferences(dto.accountId ?? existing.accountId, dto.categoryId ?? existing.categoryId, userId);
    }

    const endMode = dto.endMode ?? existing.endMode;
    this.validateEndRules(endMode, dto.endDate ?? existing.endDate?.toISOString(), dto.occurrenceLimit ?? existing.occurrenceLimit ?? undefined);

    const updated = await this.prisma.financialRecurrence.update({
      where: { id },
      data: {
        direction: dto.direction,
        title: dto.title,
        description: dto.description,
        amount: dto.amount !== undefined ? this.toDecimal(dto.amount) : undefined,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        intervalValue: dto.intervalValue,
        intervalUnit: dto.intervalUnit,
        endMode: dto.endMode,
        endDate: dto.endDate ? new Date(dto.endDate) : dto.endDate === null ? null : undefined,
        occurrenceLimit: dto.occurrenceLimit,
        status: dto.status,
        accountId: dto.accountId,
        categoryId: dto.categoryId,
        notes: dto.notes,
        isActive: dto.isActive,
        nextOccurrenceDate: dto.startDate ? new Date(dto.startDate) : undefined,
        generatedCount: dto.startDate ? 0 : undefined,
      },
      include: { account: true, category: true },
    });

    if (dto.startDate || dto.intervalValue || dto.intervalUnit || dto.endMode || dto.endDate || dto.occurrenceLimit || dto.isActive) {
      await this.prisma.financialEntry.deleteMany({
        where: {
          recurrenceId: id,
          status: FinancialEntryStatus.PLANNED,
        },
      });

      await this.prisma.financialRecurrence.update({
        where: { id },
        data: {
          generatedCount: await this.prisma.financialEntry.count({ where: { recurrenceId: id } }),
          nextOccurrenceDate: dto.startDate ? new Date(dto.startDate) : updated.nextOccurrenceDate,
        },
      });

      await this.materializeRecurrence(id);
    }

    const reloaded = await this.prisma.financialRecurrence.findUniqueOrThrow({
      where: { id },
      include: { account: true, category: true },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-recurrence.update',
      entity: 'financial_recurrences',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: this.toSummary(reloaded) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(reloaded);
  }

  async remove(id: string, userId: string, req: Request) {
    const existing = await this.prisma.financialRecurrence.findFirst({
      where: { id, userId },
      include: { account: true, category: true },
    });

    if (!existing) {
      throw new NotFoundException('Recorrência financeira não encontrada.');
    }

    await this.prisma.financialRecurrence.delete({ where: { id } });

    await this.auditLogsService.create({
      userId,
      action: 'financial-recurrence.delete',
      entity: 'financial_recurrences',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  async createFromEntryPayload(
    dto: CreateFinancialRecurrenceDto,
    userId: string,
    req: Request,
  ) {
    return this.create(dto, userId, req);
  }

  private async validateReferences(accountId: string, categoryId: string, userId: string) {
    await this.financialAccountsService.findOne(accountId, userId);
    await this.financialCategoriesService.ensureCategoryAccess(categoryId, userId);
  }

  private validateEndRules(
    endMode: RecurrenceEndMode,
    endDate?: string | null,
    occurrenceLimit?: number,
  ) {
    if (endMode === RecurrenceEndMode.UNTIL_DATE && !endDate) {
      throw new ConflictException('Defina a data final para concluir essa recorrência.');
    }

    if (endMode === RecurrenceEndMode.AFTER_OCCURRENCES && !occurrenceLimit) {
      throw new ConflictException('Informe quantas repetições essa recorrência deve gerar.');
    }
  }

  private async materializeRecurrence(recurrenceId: string, horizon = this.buildDefaultHorizon()) {
    const recurrence = await this.prisma.financialRecurrence.findUnique({
      where: { id: recurrenceId },
    });

    if (!recurrence || !recurrence.isActive) {
      return;
    }

    let nextDate = recurrence.nextOccurrenceDate;
    let generatedCount = recurrence.generatedCount;
    let active: boolean = recurrence.isActive;
    let safetyCount = 0;

    while (active && nextDate <= horizon && safetyCount < 120) {
      const nextIndex = generatedCount + 1;

      if (recurrence.endMode === RecurrenceEndMode.AFTER_OCCURRENCES && recurrence.occurrenceLimit && nextIndex > recurrence.occurrenceLimit) {
        active = false;
        break;
      }

      if (recurrence.endMode === RecurrenceEndMode.UNTIL_DATE && recurrence.endDate && nextDate > recurrence.endDate) {
        active = false;
        break;
      }

      await this.prisma.financialEntry.upsert({
        where: {
          recurrenceId_occurrenceIndex: {
            recurrenceId: recurrence.id,
            occurrenceIndex: nextIndex,
          },
        },
        update: {},
        create: {
          userId: recurrence.userId,
          direction: recurrence.direction,
          title: recurrence.title,
          description: recurrence.description,
          amount: recurrence.amount,
          transactionDate: nextDate,
          competencyDate: nextDate,
          status: recurrence.status,
          accountId: recurrence.accountId,
          categoryId: recurrence.categoryId,
          notes: recurrence.notes,
          recurrenceId: recurrence.id,
          occurrenceIndex: nextIndex,
        },
      });

      generatedCount = nextIndex;
      nextDate = this.addInterval(nextDate, recurrence.intervalValue, recurrence.intervalUnit);
      safetyCount += 1;

      if (recurrence.endMode === RecurrenceEndMode.AFTER_OCCURRENCES && recurrence.occurrenceLimit && generatedCount >= recurrence.occurrenceLimit) {
        active = false;
      }

      if (recurrence.endMode === RecurrenceEndMode.UNTIL_DATE && recurrence.endDate && nextDate > recurrence.endDate) {
        active = false;
      }
    }

    await this.prisma.financialRecurrence.update({
      where: { id: recurrence.id },
      data: {
        generatedCount,
        nextOccurrenceDate: nextDate,
        isActive: active,
      },
    });
  }

  private addInterval(date: Date, value: number, unit: RecurrenceIntervalUnit) {
    const next = new Date(date);
    if (unit === RecurrenceIntervalUnit.DAY) next.setUTCDate(next.getUTCDate() + value);
    if (unit === RecurrenceIntervalUnit.WEEK) next.setUTCDate(next.getUTCDate() + value * 7);
    if (unit === RecurrenceIntervalUnit.MONTH) next.setUTCMonth(next.getUTCMonth() + value);
    if (unit === RecurrenceIntervalUnit.YEAR) next.setUTCFullYear(next.getUTCFullYear() + value);
    return next;
  }

  private buildDefaultHorizon() {
    const horizon = new Date();
    horizon.setUTCMonth(horizon.getUTCMonth() + 3);
    return horizon;
  }

  private toDecimal(value: number) {
    return new Prisma.Decimal(value.toFixed(2));
  }

  private toSummary(item: {
    id: string;
    direction: FinancialRecurrenceSummary['direction'];
    title: string;
    description: string | null;
    amount: Prisma.Decimal;
    startDate: Date;
    intervalValue: number;
    intervalUnit: FinancialRecurrenceSummary['intervalUnit'];
    endMode: FinancialRecurrenceSummary['endMode'];
    endDate: Date | null;
    occurrenceLimit: number | null;
    generatedCount: number;
    nextOccurrenceDate: Date;
    status: FinancialRecurrenceSummary['status'];
    notes: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    account: {
      id: string;
      name: string;
      type: FinancialRecurrenceSummary['account']['type'];
      institution: string | null;
      initialBalance: Prisma.Decimal;
      color: string | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    };
    category: {
      id: string;
      code: string | null;
      name: string;
      type: FinancialRecurrenceSummary['category']['type'];
      icon: string | null;
      color: string | null;
      sortOrder: number;
      isSystem: boolean;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    };
  }): FinancialRecurrenceSummary {
    return {
      id: item.id,
      direction: item.direction,
      title: item.title,
      description: item.description,
      amount: Number(item.amount),
      startDate: item.startDate.toISOString(),
      intervalValue: item.intervalValue,
      intervalUnit: item.intervalUnit,
      endMode: item.endMode,
      endDate: item.endDate?.toISOString() ?? null,
      occurrenceLimit: item.occurrenceLimit,
      generatedCount: item.generatedCount,
      nextOccurrenceDate: item.nextOccurrenceDate.toISOString(),
      status: item.status,
      notes: item.notes,
      isActive: item.isActive,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      account: {
        id: item.account.id,
        name: item.account.name,
        type: item.account.type,
        institution: item.account.institution,
        initialBalance: Number(item.account.initialBalance),
        color: item.account.color,
        isActive: item.account.isActive,
        createdAt: item.account.createdAt.toISOString(),
        updatedAt: item.account.updatedAt.toISOString(),
      },
      category: {
        id: item.category.id,
        code: item.category.code,
        name: item.category.name,
        type: item.category.type,
        icon: item.category.icon,
        color: item.category.color,
        sortOrder: item.category.sortOrder,
        isSystem: item.category.isSystem,
        isActive: item.category.isActive,
        createdAt: item.category.createdAt.toISOString(),
        updatedAt: item.category.updatedAt.toISOString(),
      },
    };
  }
}
