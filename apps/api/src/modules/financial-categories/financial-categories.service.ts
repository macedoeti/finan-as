import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import type { FinancialCategorySummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateFinancialCategoryDto } from './dto/create-financial-category.dto';
import { UpdateFinancialCategoryDto } from './dto/update-financial-category.dto';
import { FinancialCategoryQueryDto } from './dto/financial-category-query.dto';
import { getRequestMetadata } from '../../shared/utils/request-metadata';

@Injectable()
export class FinancialCategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(userId: string, query: FinancialCategoryQueryDto) {
    const categories = await this.prisma.financialCategory.findMany({
      where: {
        type: query.type,
        isActive: true,
        OR: [{ isSystem: true }, { userId }],
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    return categories.map((item) => this.toSummary(item));
  }

  async findOne(id: string, userId: string) {
    const category = await this.prisma.financialCategory.findFirst({
      where: {
        id,
        OR: [{ isSystem: true }, { userId }],
      },
    });

    if (!category) {
      throw new NotFoundException('Categoria financeira nao encontrada');
    }

    return this.toSummary(category);
  }

  async create(dto: CreateFinancialCategoryDto, userId: string, req: Request) {
    const existing = await this.prisma.financialCategory.findFirst({
      where: {
        userId,
        type: dto.type,
        name: {
          equals: dto.name,
          mode: 'insensitive',
        },
      },
    });

    if (existing) {
      throw new ConflictException('Ja existe uma categoria financeira com esse nome');
    }

    const created = await this.prisma.financialCategory.create({
      data: {
        userId,
        name: dto.name,
        type: dto.type,
        icon: dto.icon,
        color: dto.color,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-category.create',
      entity: 'financial_categories',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async update(id: string, dto: UpdateFinancialCategoryDto, userId: string, req: Request) {
    const existing = await this.prisma.financialCategory.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Categoria financeira nao encontrada');
    }

    const updated = await this.prisma.financialCategory.update({
      where: { id },
      data: {
        name: dto.name,
        type: dto.type,
        icon: dto.icon,
        color: dto.color,
        sortOrder: dto.sortOrder,
        isActive: dto.isActive,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'financial-category.update',
      entity: 'financial_categories',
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
    const existing = await this.prisma.financialCategory.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Categoria financeira nao encontrada');
    }

    const linkedEntries = await this.prisma.financialEntry.count({
      where: { categoryId: id },
    });

    if (linkedEntries > 0) {
      throw new ConflictException(
        'Nao e possivel excluir uma categoria financeira com lancamentos vinculados',
      );
    }

    await this.prisma.financialCategory.delete({ where: { id } });

    await this.auditLogsService.create({
      userId,
      action: 'financial-category.delete',
      entity: 'financial_categories',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  async ensureCategoryAccess(categoryId: string, userId: string) {
    const category = await this.prisma.financialCategory.findFirst({
      where: {
        id: categoryId,
        isActive: true,
        OR: [{ isSystem: true }, { userId }],
      },
    });

    if (!category) {
      throw new NotFoundException('Categoria financeira nao encontrada');
    }

    return category;
  }

  private toSummary(category: {
    id: string;
    code: string | null;
    name: string;
    type: FinancialCategorySummary['type'];
    icon: string | null;
    color: string | null;
    sortOrder: number;
    isSystem: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): FinancialCategorySummary {
    return {
      id: category.id,
      code: category.code,
      name: category.name,
      type: category.type,
      icon: category.icon,
      color: category.color,
      sortOrder: category.sortOrder,
      isSystem: category.isSystem,
      isActive: category.isActive,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  }
}
