import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FinancialEntryStatus, Prisma, RecurrenceEndMode, RecurrenceIntervalUnit } from '@prisma/client';
import type { Request } from 'express';
import type { FamilyMemberSummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { UpdateFamilyMemberDto } from './dto/update-family-member.dto';

@Injectable()
export class FamilyMembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(userId: string, query: PaginationQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.familyMember.findMany({
        where: { userId },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ isDependent: 'desc' }, { name: 'asc' }],
      }),
      this.prisma.familyMember.count({ where: { userId } }),
    ]);

    return {
      data: items.map((item) => this.toSummary(item)),
      meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
    };
  }

  async create(dto: CreateFamilyMemberDto, userId: string, req: Request) {
    await this.validatePensionSetup(dto, userId);
    const pensionCategoryId = this.shouldCreatePensionExpense(dto)
      ? await this.ensurePensionCategory()
      : null;

    const created = await this.prisma.$transaction(async (tx) => {
      const member = await tx.familyMember.create({
        data: {
          userId,
          name: dto.name,
          relationship: dto.relationship,
          birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
          isDependent: dto.isDependent ?? true,
          livesWithUser: dto.livesWithUser ?? true,
          paysPension: dto.paysPension ?? false,
          pensionAmount:
            dto.pensionAmount !== undefined ? this.toDecimal(dto.pensionAmount) : null,
          pensionDay: dto.pensionDay,
          pensionAccountId: dto.pensionAccountId,
          autoCreatePensionExpense: dto.autoCreatePensionExpense ?? false,
          estimatedMonthlyCost:
            dto.estimatedMonthlyCost !== undefined ? this.toDecimal(dto.estimatedMonthlyCost) : null,
          notes: dto.notes,
        },
      });

      if (pensionCategoryId && dto.pensionAmount && dto.pensionDay && dto.pensionAccountId) {
        const recurrence = await tx.financialRecurrence.create({
          data: {
            userId,
            direction: 'EXPENSE',
            title: `Pensão de ${dto.name}`,
            description: 'Despesa mensal criada automaticamente a partir do cadastro familiar.',
            amount: this.toDecimal(dto.pensionAmount),
            startDate: this.buildMonthlyStartDate(dto.pensionDay),
            intervalValue: 1,
            intervalUnit: RecurrenceIntervalUnit.MONTH,
            endMode: RecurrenceEndMode.NEVER,
            generatedCount: 0,
            nextOccurrenceDate: this.buildMonthlyStartDate(dto.pensionDay),
            status: FinancialEntryStatus.PLANNED,
            accountId: dto.pensionAccountId,
            categoryId: pensionCategoryId,
            notes: `Rotina automática vinculada a ${dto.name}.`,
            isActive: true,
          },
        });

        return tx.familyMember.update({
          where: { id: member.id },
          data: { pensionRecurrenceId: recurrence.id },
        });
      }

      return member;
    });

    await this.auditLogsService.create({
      userId,
      action: 'family-member.create',
      entity: 'family_members',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async update(id: string, dto: UpdateFamilyMemberDto, userId: string, req: Request) {
    const existing = await this.prisma.familyMember.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Membro da família não encontrado.');
    const nextState = {
      name: dto.name ?? existing.name,
      relationship: dto.relationship ?? existing.relationship,
      birthDate:
        dto.birthDate !== undefined
          ? dto.birthDate
            ? new Date(dto.birthDate)
            : null
          : existing.birthDate,
      isDependent: dto.isDependent ?? existing.isDependent,
      livesWithUser: dto.livesWithUser ?? existing.livesWithUser,
      paysPension: dto.paysPension ?? existing.paysPension,
      pensionAmount:
        dto.pensionAmount !== undefined
          ? dto.pensionAmount
          : existing.pensionAmount
            ? Number(existing.pensionAmount)
            : undefined,
      pensionDay: dto.pensionDay ?? existing.pensionDay ?? undefined,
      pensionAccountId: dto.pensionAccountId ?? existing.pensionAccountId ?? undefined,
      autoCreatePensionExpense:
        dto.autoCreatePensionExpense ?? existing.autoCreatePensionExpense,
      estimatedMonthlyCost:
        dto.estimatedMonthlyCost !== undefined
          ? dto.estimatedMonthlyCost
          : existing.estimatedMonthlyCost
            ? Number(existing.estimatedMonthlyCost)
            : undefined,
      notes: dto.notes ?? existing.notes ?? undefined,
    };
    await this.validatePensionSetup(nextState, userId);
    const pensionCategoryId = this.shouldCreatePensionExpense(nextState)
      ? await this.ensurePensionCategory()
      : null;

    const updated = await this.prisma.$transaction(async (tx) => {
      let pensionRecurrenceId = existing.pensionRecurrenceId;

      if (!this.shouldCreatePensionExpense(nextState) && existing.pensionRecurrenceId) {
        await tx.financialRecurrence.delete({ where: { id: existing.pensionRecurrenceId } });
        pensionRecurrenceId = null;
      }

      if (
        pensionCategoryId &&
        nextState.pensionAmount &&
        nextState.pensionDay &&
        nextState.pensionAccountId
      ) {
        const recurrenceData = {
          title: `Pensão de ${nextState.name}`,
          description: 'Despesa mensal criada automaticamente a partir do cadastro familiar.',
          amount: this.toDecimal(nextState.pensionAmount),
          startDate: this.buildMonthlyStartDate(nextState.pensionDay),
          nextOccurrenceDate: this.buildMonthlyStartDate(nextState.pensionDay),
          accountId: nextState.pensionAccountId,
          categoryId: pensionCategoryId,
          notes: `Rotina automática vinculada a ${nextState.name}.`,
          isActive: true,
        };

        if (existing.pensionRecurrenceId) {
          await tx.financialRecurrence.update({
            where: { id: existing.pensionRecurrenceId },
            data: recurrenceData,
          });
          pensionRecurrenceId = existing.pensionRecurrenceId;
        } else {
          const recurrence = await tx.financialRecurrence.create({
            data: {
              userId,
              direction: 'EXPENSE',
              intervalValue: 1,
              intervalUnit: RecurrenceIntervalUnit.MONTH,
              endMode: RecurrenceEndMode.NEVER,
              generatedCount: 0,
              status: FinancialEntryStatus.PLANNED,
              ...recurrenceData,
            },
          });
          pensionRecurrenceId = recurrence.id;
        }
      }

      return tx.familyMember.update({
        where: { id },
        data: {
          name: dto.name,
          relationship: dto.relationship,
          birthDate:
            dto.birthDate !== undefined
              ? dto.birthDate
                ? new Date(dto.birthDate)
                : null
              : undefined,
          isDependent: dto.isDependent,
          livesWithUser: dto.livesWithUser,
          paysPension: dto.paysPension,
          pensionAmount:
            dto.pensionAmount !== undefined ? this.toDecimal(dto.pensionAmount) : undefined,
          pensionDay: dto.pensionDay,
          pensionAccountId: dto.pensionAccountId,
          autoCreatePensionExpense: dto.autoCreatePensionExpense,
          pensionRecurrenceId,
          estimatedMonthlyCost:
            dto.estimatedMonthlyCost !== undefined
              ? this.toDecimal(dto.estimatedMonthlyCost)
              : undefined,
          notes: dto.notes,
        },
      });
    });

    await this.auditLogsService.create({
      userId,
      action: 'family-member.update',
      entity: 'family_members',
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
    const existing = await this.prisma.familyMember.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Membro da família não encontrado.');

    await this.prisma.$transaction(async (tx) => {
      if (existing.pensionRecurrenceId) {
        await tx.financialRecurrence.delete({ where: { id: existing.pensionRecurrenceId } });
      }
      await tx.familyMember.delete({ where: { id } });
    });
    await this.auditLogsService.create({
      userId,
      action: 'family-member.delete',
      entity: 'family_members',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  private toDecimal(value: number) {
    return new Prisma.Decimal(value.toFixed(2));
  }

  private shouldCreatePensionExpense(values: {
    paysPension?: boolean;
    autoCreatePensionExpense?: boolean;
  }) {
    return Boolean(values.paysPension && values.autoCreatePensionExpense);
  }

  private async validatePensionSetup(
    values: {
      paysPension?: boolean;
      autoCreatePensionExpense?: boolean;
      pensionAmount?: number;
      pensionDay?: number;
      pensionAccountId?: string;
    },
    userId: string,
  ) {
    if (!this.shouldCreatePensionExpense(values)) {
      return;
    }

    if (!values.pensionAmount || values.pensionAmount <= 0) {
      throw new BadRequestException('Informe o valor mensal da pensão para criar a despesa automática.');
    }

    if (!values.pensionDay || values.pensionDay < 1 || values.pensionDay > 31) {
      throw new BadRequestException('Escolha o dia do mês em que a pensão costuma ser paga.');
    }

    if (!values.pensionAccountId) {
      throw new BadRequestException('Escolha a conta que deve receber essa despesa automática.');
    }

    const account = await this.prisma.financialAccount.findFirst({
      where: {
        id: values.pensionAccountId,
        userId,
      },
    });

    if (!account) {
      throw new BadRequestException('A conta escolhida para a pensão não foi encontrada.');
    }
  }

  private async ensurePensionCategory() {
    const category = await this.prisma.financialCategory.upsert({
      where: { code: 'expense-family-support' },
      update: {
        name: 'Pensão e apoio familiar',
        type: 'EXPENSE',
        isSystem: true,
        isActive: true,
      },
      create: {
        code: 'expense-family-support',
        name: 'Pensão e apoio familiar',
        type: 'EXPENSE',
        color: '#fb7185',
        sortOrder: 90,
        isSystem: true,
        isActive: true,
      },
    });

    return category.id;
  }

  private buildMonthlyStartDate(day: number) {
    const now = new Date();
    const currentMonthLastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const target = new Date(now.getFullYear(), now.getMonth(), Math.min(day, currentMonthLastDay));

    if (target < now) {
      const nextMonthLastDay = new Date(target.getFullYear(), target.getMonth() + 2, 0).getDate();
      target.setMonth(target.getMonth() + 1);
      target.setDate(Math.min(day, nextMonthLastDay));
    }

    return target;
  }

  private toSummary(item: {
    id: string; name: string; relationship: FamilyMemberSummary['relationship']; birthDate: Date | null;
    isDependent: boolean; livesWithUser: boolean; paysPension: boolean; pensionAmount: Prisma.Decimal | null;
    pensionDay: number | null; pensionAccountId: string | null; autoCreatePensionExpense: boolean;
    pensionRecurrenceId: string | null; estimatedMonthlyCost: Prisma.Decimal | null; notes: string | null;
    createdAt: Date; updatedAt: Date;
  }): FamilyMemberSummary {
    return {
      id: item.id,
      name: item.name,
      relationship: item.relationship,
      birthDate: item.birthDate?.toISOString() ?? null,
      isDependent: item.isDependent,
      livesWithUser: item.livesWithUser,
      paysPension: item.paysPension,
      pensionAmount: item.pensionAmount ? Number(item.pensionAmount) : null,
      pensionDay: item.pensionDay,
      pensionAccountId: item.pensionAccountId,
      autoCreatePensionExpense: item.autoCreatePensionExpense,
      pensionRecurrenceId: item.pensionRecurrenceId,
      estimatedMonthlyCost: item.estimatedMonthlyCost ? Number(item.estimatedMonthlyCost) : null,
      notes: item.notes,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }
}
