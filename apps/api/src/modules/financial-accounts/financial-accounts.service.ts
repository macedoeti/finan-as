import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import type { FinancialAccountSummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateFinancialAccountDto } from './dto/create-financial-account.dto';
import { UpdateFinancialAccountDto } from './dto/update-financial-account.dto';
import { getRequestMetadata } from '../../shared/utils/request-metadata';

@Injectable()
export class FinancialAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(userId: string, query: PaginationQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.financialAccount.findMany({
        where: { userId },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      }),
      this.prisma.financialAccount.count({ where: { userId } }),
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
    const account = await this.prisma.financialAccount.findFirst({
      where: { id, userId },
    });

    if (!account) {
      throw new NotFoundException('Conta financeira nao encontrada');
    }

    return this.toSummary(account);
  }

  async create(dto: CreateFinancialAccountDto, userId: string, req: Request) {
    const created = await this.prisma.financialAccount.create({
      data: {
        userId,
        name: dto.name,
        type: dto.type,
        institution: dto.institution,
        initialBalance: this.toDecimal(dto.initialBalance ?? 0),
        color: dto.color,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-account.create',
      entity: 'financial_accounts',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async update(id: string, dto: UpdateFinancialAccountDto, userId: string, req: Request) {
    const existing = await this.prisma.financialAccount.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Conta financeira nao encontrada');
    }

    const updated = await this.prisma.financialAccount.update({
      where: { id },
      data: {
        name: dto.name,
        type: dto.type,
        institution: dto.institution,
        initialBalance:
          dto.initialBalance !== undefined ? this.toDecimal(dto.initialBalance) : undefined,
        color: dto.color,
        isActive: dto.isActive,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-account.update',
      entity: 'financial_accounts',
      entityId: updated.id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: this.toSummary(updated) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(updated);
  }

  async remove(id: string, userId: string, req: Request) {
    const existing = await this.prisma.financialAccount.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Conta financeira nao encontrada');
    }

    const linkedEntries = await this.prisma.financialEntry.count({
      where: { accountId: id },
    });

    if (linkedEntries > 0) {
      throw new ConflictException(
        'Nao e possivel excluir uma conta financeira com lancamentos vinculados',
      );
    }

    await this.prisma.financialAccount.delete({
      where: { id },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-account.delete',
      entity: 'financial_accounts',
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

  private toSummary(account: {
    id: string;
    name: string;
    type: FinancialAccountSummary['type'];
    institution: string | null;
    initialBalance: Prisma.Decimal;
    color: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): FinancialAccountSummary {
    return {
      id: account.id,
      name: account.name,
      type: account.type,
      institution: account.institution,
      initialBalance: Number(account.initialBalance),
      color: account.color,
      isActive: account.isActive,
      createdAt: account.createdAt.toISOString(),
      updatedAt: account.updatedAt.toISOString(),
    };
  }
}
