import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { RolesService } from '../roles/roles.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { getRequestMetadata } from '../../shared/utils/request-metadata';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rolesService: RolesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: PaginationQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      data: items.map((item) => this.rolesService.toUserSummary(item)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario nao encontrado');
    }

    return this.rolesService.toUserSummary(user);
  }

  async create(dto: CreateUserDto, actorId: string, req: Request) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new ConflictException('Ja existe um usuario com este e-mail');
    }

    const roleIds = [...new Set(dto.roleIds)];
    await this.ensureRolesExist(roleIds);

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const created = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: normalizedEmail,
        passwordHash,
        phone: dto.phone,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
        incomeRange: dto.incomeRange,
        status: dto.status ?? UserStatus.ACTIVE,
        roles: {
          createMany: {
            data: roleIds.map((roleId) => ({ roleId })),
          },
        },
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'user.create',
      entity: 'users',
      entityId: created.id,
      newValues: {
        name: created.name,
        email: created.email,
        status: created.status,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.rolesService.toUserSummary(created);
  }

  async update(id: string, dto: UpdateUserDto, actorId: string, req: Request) {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: {
        roles: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Usuario nao encontrado');
    }

    const normalizedEmail = dto.email?.trim().toLowerCase();
    if (normalizedEmail && normalizedEmail !== existing.email) {
      const emailOwner = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (emailOwner && emailOwner.id !== id) {
        throw new ConflictException('Ja existe um usuario com este e-mail');
      }
    }

    const roleIds = dto.roleIds ? [...new Set(dto.roleIds)] : undefined;
    if (roleIds) {
      await this.ensureRolesExist(roleIds);
    }

    const passwordHash = dto.password ? await bcrypt.hash(dto.password, 12) : undefined;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          name: dto.name,
          email: normalizedEmail,
          phone: dto.phone,
          birthDate:
            dto.birthDate !== undefined
              ? dto.birthDate
                ? new Date(dto.birthDate)
                : null
              : undefined,
          incomeRange: dto.incomeRange,
          status: dto.status,
          passwordHash,
        },
      });

      if (roleIds) {
        await tx.userRole.deleteMany({ where: { userId: id } });
        await tx.userRole.createMany({
          data: roleIds.map((roleId) => ({ userId: id, roleId })),
        });
      }
    });

    const updated = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'user.update',
      entity: 'users',
      entityId: id,
      oldValues: {
        name: existing.name,
        email: existing.email,
        status: existing.status,
      },
      newValues: {
        name: updated.name,
        email: updated.email,
        status: updated.status,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.rolesService.toUserSummary(updated);
  }

  async remove(id: string, actorId: string, req: Request) {
    if (id === actorId) {
      throw new ConflictException('Nao e permitido remover o proprio usuario logado');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Usuario nao encontrado');
    }

    await this.prisma.user.delete({ where: { id } });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'user.delete',
      entity: 'users',
      entityId: id,
      oldValues: {
        name: existing.name,
        email: existing.email,
        status: existing.status,
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  private async ensureRolesExist(roleIds: string[]) {
    const existingRoles = await this.prisma.role.findMany({
      where: {
        id: {
          in: roleIds,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingRoles.length !== roleIds.length) {
      throw new NotFoundException('Um ou mais perfis informados nao existem');
    }
  }
}
