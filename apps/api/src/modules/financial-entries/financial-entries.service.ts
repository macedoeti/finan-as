import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import type { FinancialEntrySummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { FinancialAccountsService } from '../financial-accounts/financial-accounts.service';
import { FinancialCategoriesService } from '../financial-categories/financial-categories.service';
import { FinancialRecurrencesService } from '../financial-recurrences/financial-recurrences.service';
import { CreateFinancialEntryDto } from './dto/create-financial-entry.dto';
import { UpdateFinancialEntryDto } from './dto/update-financial-entry.dto';
import { FinancialEntryQueryDto } from './dto/financial-entry-query.dto';
import { getRequestMetadata } from '../../shared/utils/request-metadata';

@Injectable()
export class FinancialEntriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly financialAccountsService: FinancialAccountsService,
    private readonly financialCategoriesService: FinancialCategoriesService,
    private readonly financialRecurrencesService: FinancialRecurrencesService,
  ) {}

  async findAll(userId: string, query: FinancialEntryQueryDto) {
    await this.financialRecurrencesService.syncDueRecurrences(userId);

    const where: Prisma.FinancialEntryWhereInput = {
      userId,
      direction: query.direction,
      status: query.status,
      accountId: query.accountId,
      categoryId: query.categoryId,
    };

    if (query.month && query.year) {
      const range = this.buildMonthRange(query.month, query.year);
      where.competencyDate = {
        gte: range.start,
        lt: range.end,
      };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.financialEntry.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          account: true,
          category: true,
          recurrence: true,
        },
      }),
      this.prisma.financialEntry.count({ where }),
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

  async findOne(id: string, userId: string) {
    const entry = await this.prisma.financialEntry.findFirst({
      where: { id, userId },
      include: {
        account: true,
        category: true,
        recurrence: true,
      },
    });

    if (!entry) {
      throw new NotFoundException('Lancamento financeiro nao encontrado');
    }

    return this.toSummary(entry);
  }

  async create(dto: CreateFinancialEntryDto, userId: string, req: Request) {
    if (dto.createRecurrence && dto.recurrence) {
      return this.financialRecurrencesService.createFromEntryPayload(
        {
          ...dto.recurrence,
          direction: dto.direction,
          title: dto.title,
          description: dto.description,
          amount: dto.amount,
          startDate: dto.transactionDate,
          status: dto.status,
          accountId: dto.accountId,
          categoryId: dto.categoryId,
          notes: dto.notes,
        },
        userId,
        req,
      );
    }

    await this.financialAccountsService.findOne(dto.accountId, userId);
    await this.financialCategoriesService.ensureCategoryAccess(dto.categoryId, userId);

    const created = await this.prisma.financialEntry.create({
      data: {
        userId,
        direction: dto.direction,
        title: dto.title,
        description: dto.description,
        amount: this.toDecimal(dto.amount),
        transactionDate: new Date(dto.transactionDate),
        competencyDate: new Date(dto.competencyDate ?? dto.transactionDate),
        status: dto.status,
        accountId: dto.accountId,
        categoryId: dto.categoryId,
        notes: dto.notes,
      },
      include: {
        account: true,
        category: true,
        recurrence: true,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-entry.create',
      entity: 'financial_entries',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async update(id: string, dto: UpdateFinancialEntryDto, userId: string, req: Request) {
    const existing = await this.prisma.financialEntry.findFirst({
      where: { id, userId },
      include: {
        account: true,
        category: true,
        recurrence: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Lancamento financeiro nao encontrado');
    }

    if (dto.accountId) {
      await this.financialAccountsService.findOne(dto.accountId, userId);
    }

    if (dto.categoryId) {
      await this.financialCategoriesService.ensureCategoryAccess(dto.categoryId, userId);
    }

    const updated = await this.prisma.financialEntry.update({
      where: { id },
      data: {
        direction: dto.direction,
        title: dto.title,
        description: dto.description,
        amount: dto.amount !== undefined ? this.toDecimal(dto.amount) : undefined,
        transactionDate: dto.transactionDate ? new Date(dto.transactionDate) : undefined,
        competencyDate: dto.competencyDate ? new Date(dto.competencyDate) : undefined,
        status: dto.status,
        accountId: dto.accountId,
        categoryId: dto.categoryId,
        notes: dto.notes,
      },
      include: {
        account: true,
        category: true,
        recurrence: true,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-entry.update',
      entity: 'financial_entries',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: this.toSummary(updated) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(updated);
  }

  async remove(id: string, userId: string, req: Request) {
    const existing = await this.prisma.financialEntry.findFirst({
      where: { id, userId },
      include: {
        account: true,
        category: true,
        recurrence: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Lancamento financeiro nao encontrado');
    }

    await this.prisma.financialEntry.delete({
      where: { id },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-entry.delete',
      entity: 'financial_entries',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  private buildMonthRange(month: number, year: number) {
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    return { start, end };
  }

  private toDecimal(value: number) {
    return new Prisma.Decimal(value.toFixed(2));
  }

  private toSummary(entry: {
    id: string;
    direction: FinancialEntrySummary['direction'];
    title: string;
    description: string | null;
    amount: Prisma.Decimal;
    transactionDate: Date;
    competencyDate: Date;
    status: FinancialEntrySummary['status'];
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    account: {
      id: string;
      name: string;
      type: FinancialEntrySummary['account']['type'];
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
      type: FinancialEntrySummary['category']['type'];
      icon: string | null;
      color: string | null;
      sortOrder: number;
      isSystem: boolean;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    };
    recurrence: {
      id: string;
      intervalValue: number;
      intervalUnit: NonNullable<FinancialEntrySummary['recurrence']>['intervalUnit'];
      endMode: NonNullable<FinancialEntrySummary['recurrence']>['endMode'];
      isActive: boolean;
    } | null;
    occurrenceIndex: number | null;
  }): FinancialEntrySummary {
    return {
      id: entry.id,
      direction: entry.direction,
      title: entry.title,
      description: entry.description,
      amount: Number(entry.amount),
      transactionDate: entry.transactionDate.toISOString(),
      competencyDate: entry.competencyDate.toISOString(),
      status: entry.status,
      notes: entry.notes,
      recurrence: entry.recurrence
        ? {
            id: entry.recurrence.id,
            intervalValue: entry.recurrence.intervalValue,
            intervalUnit: entry.recurrence.intervalUnit,
            endMode: entry.recurrence.endMode,
            isActive: entry.recurrence.isActive,
            occurrenceIndex: entry.occurrenceIndex,
          }
        : null,
      createdAt: entry.createdAt.toISOString(),
      updatedAt: entry.updatedAt.toISOString(),
      account: {
        id: entry.account.id,
        name: entry.account.name,
        type: entry.account.type,
        institution: entry.account.institution,
        initialBalance: Number(entry.account.initialBalance),
        color: entry.account.color,
        isActive: entry.account.isActive,
        createdAt: entry.account.createdAt.toISOString(),
        updatedAt: entry.account.updatedAt.toISOString(),
      },
      category: {
        id: entry.category.id,
        code: entry.category.code,
        name: entry.category.name,
        type: entry.category.type,
        icon: entry.category.icon,
        color: entry.category.color,
        sortOrder: entry.category.sortOrder,
        isSystem: entry.category.isSystem,
        isActive: entry.category.isActive,
        createdAt: entry.category.createdAt.toISOString(),
        updatedAt: entry.category.updatedAt.toISOString(),
      },
    };
  }
}
