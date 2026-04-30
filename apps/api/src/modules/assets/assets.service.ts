import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import type { AssetSummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';
import { CreateAssetDto } from './dto/create-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';

@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(userId: string, query: PaginationQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.asset.findMany({
        where: { userId },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.asset.count({ where: { userId } }),
    ]);

    return {
      data: items.map((item) => this.toSummary(item)),
      meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
    };
  }

  async create(dto: CreateAssetDto, userId: string, req: Request) {
    const created = await this.prisma.asset.create({
      data: {
        userId,
        name: dto.name,
        type: dto.type,
        currentValue: this.toDecimal(dto.currentValue),
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : null,
        ownerName: dto.ownerName,
        notes: dto.notes,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'asset.create',
      entity: 'assets',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async update(id: string, dto: UpdateAssetDto, userId: string, req: Request) {
    const existing = await this.prisma.asset.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Item patrimonial não encontrado.');

    const updated = await this.prisma.asset.update({
      where: { id },
      data: {
        name: dto.name,
        type: dto.type,
        currentValue: dto.currentValue !== undefined ? this.toDecimal(dto.currentValue) : undefined,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : dto.acquisitionDate === null ? null : undefined,
        ownerName: dto.ownerName,
        notes: dto.notes,
        isActive: dto.isActive,
      },
    });

    await this.auditLogsService.create({
      userId,
      action: 'asset.update',
      entity: 'assets',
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
    const existing = await this.prisma.asset.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Item patrimonial não encontrado.');

    await this.prisma.asset.delete({ where: { id } });
    await this.auditLogsService.create({
      userId,
      action: 'asset.delete',
      entity: 'assets',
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

  private toSummary(item: {
    id: string; name: string; type: AssetSummary['type']; currentValue: Prisma.Decimal; acquisitionDate: Date | null;
    ownerName: string | null; notes: string | null; isActive: boolean; createdAt: Date; updatedAt: Date;
  }): AssetSummary {
    return {
      id: item.id,
      name: item.name,
      type: item.type,
      currentValue: Number(item.currentValue),
      acquisitionDate: item.acquisitionDate?.toISOString() ?? null,
      ownerName: item.ownerName,
      notes: item.notes,
      isActive: item.isActive,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }
}
