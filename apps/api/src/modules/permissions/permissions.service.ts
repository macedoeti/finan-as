import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PERMISSION_DEFINITIONS } from '@acme/types';
import type { PermissionSummary } from '@acme/types';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: {
        code: 'asc',
      },
    });

    return permissions.map((permission) => this.toSummary(permission));
  }

  async findOne(id: string) {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
    });

    if (!permission) {
      throw new NotFoundException('Permissão não encontrada');
    }

    return this.toSummary(permission);
  }

  async create(dto: CreatePermissionDto, actorId: string, req: Request) {
    const code = dto.code.trim().toLowerCase();
    const existing = await this.prisma.permission.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException('Já existe uma permissão com esse código interno.');
    }

    const created = await this.prisma.permission.create({
      data: {
        code,
        description: dto.description.trim(),
      },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'permission.create',
      entity: 'permissions',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async update(id: string, dto: UpdatePermissionDto, actorId: string, req: Request) {
    const existing = await this.prisma.permission.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Permissão não encontrada');
    }

    const nextCode = dto.code?.trim().toLowerCase();
    if (this.isCorePermission(existing.code) && nextCode && nextCode !== existing.code) {
      throw new BadRequestException(
        'As permissões principais do sistema podem ter a descrição ajustada, mas não o código alterado.',
      );
    }

    if (nextCode && nextCode !== existing.code) {
      const owner = await this.prisma.permission.findUnique({
        where: { code: nextCode },
      });

      if (owner && owner.id !== id) {
        throw new ConflictException('Já existe uma permissão com esse código interno.');
      }
    }

    const updated = await this.prisma.permission.update({
      where: { id },
      data: {
        code: nextCode,
        description: dto.description?.trim(),
      },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'permission.update',
      entity: 'permissions',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: this.toSummary(updated) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(updated);
  }

  async remove(id: string, actorId: string, req: Request) {
    const existing = await this.prisma.permission.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            roles: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Permissão não encontrada');
    }

    if (this.isCorePermission(existing.code)) {
      throw new BadRequestException('As permissões principais do sistema não podem ser excluídas.');
    }

    if (existing._count.roles > 0) {
      throw new ConflictException(
        'Essa permissão ainda está ligada a perfis de acesso. Remova os vínculos antes de excluir.',
      );
    }

    await this.prisma.permission.delete({
      where: { id },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'permission.delete',
      entity: 'permissions',
      entityId: id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  private toSummary(permission: {
    id: string;
    code: string;
    description: string;
    createdAt: Date;
    updatedAt: Date;
  }): PermissionSummary {
    return {
      id: permission.id,
      code: permission.code,
      description: permission.description,
      isCore: this.isCorePermission(permission.code),
      createdAt: permission.createdAt.toISOString(),
      updatedAt: permission.updatedAt.toISOString(),
    };
  }

  private isCorePermission(code: string) {
    return PERMISSION_DEFINITIONS.some((permission) => permission.code === code);
  }
}
