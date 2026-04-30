import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PermissionCode, RoleSummary, UserSummary } from '@acme/types';
import { ROLE_DEFINITIONS } from '@acme/types';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  findAll() {
    return this.prisma.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException('Perfil nao encontrado');
    }

    return this.toRoleSummary(role);
  }

  async create(dto: CreateRoleDto, actorId: string, req: Request) {
    const name = dto.name.trim();
    const existing = await this.prisma.role.findUnique({
      where: { name },
    });

    if (existing) {
      throw new ConflictException('Ja existe um perfil com esse nome');
    }

    const permissionIds = [...new Set(dto.permissionIds)];
    await this.ensurePermissionsExist(permissionIds);

    const created = await this.prisma.role.create({
      data: {
        name,
        description: dto.description.trim(),
        permissions: {
          createMany: {
            data: permissionIds.map((permissionId) => ({ permissionId })),
          },
        },
      },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'role.create',
      entity: 'roles',
      entityId: created.id,
      newValues: this.toRoleSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toRoleSummary(created);
  }

  async update(id: string, dto: UpdateRoleDto, actorId: string, req: Request) {
    const existing = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Perfil nao encontrado');
    }

    if (existing.name === 'Super Admin' && dto.permissionIds) {
      throw new BadRequestException(
        'O perfil Super Admin já nasce com acesso total e não pode ter suas permissões alteradas por aqui.',
      );
    }

    if (this.isCoreRole(existing.name) && dto.name && dto.name.trim() !== existing.name) {
      throw new BadRequestException(
        'Os perfis principais do sistema podem ter a descrição ajustada, mas não o nome alterado.',
      );
    }

    const normalizedName = dto.name?.trim();
    if (normalizedName && normalizedName !== existing.name) {
      const owner = await this.prisma.role.findUnique({
        where: { name: normalizedName },
      });

      if (owner && owner.id !== id) {
        throw new ConflictException('Ja existe um perfil com esse nome');
      }
    }

    const permissionIds = dto.permissionIds ? [...new Set(dto.permissionIds)] : undefined;
    if (permissionIds) {
      await this.ensurePermissionsExist(permissionIds);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id },
        data: {
          name: normalizedName,
          description: dto.description?.trim(),
        },
      });

      if (permissionIds) {
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId: id, permissionId })),
        });
      }
    });

    const updated = await this.prisma.role.findUniqueOrThrow({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'role.update',
      entity: 'roles',
      entityId: id,
      oldValues: this.toRoleSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: this.toRoleSummary(updated) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toRoleSummary(updated);
  }

  async remove(id: string, actorId: string, req: Request) {
    const existing = await this.prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Perfil nao encontrado');
    }

    if (this.isCoreRole(existing.name)) {
      throw new BadRequestException('Os perfis principais do sistema nao podem ser excluidos.');
    }

    if (existing._count.users > 0) {
      throw new ConflictException(
        'Esse perfil ainda está vinculado a pessoas com acesso. Remova os vínculos antes de excluir.',
      );
    }

    await this.prisma.role.delete({
      where: { id },
    });

    await this.auditLogsService.create({
      userId: actorId,
      action: 'role.delete',
      entity: 'roles',
      entityId: id,
      oldValues: this.toRoleSummary(existing) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  extractPermissionCodes(
    assignments: Array<{
      role: {
        permissions: Array<{
          permission: {
            code: string;
          };
        }>;
      };
    }>,
  ) {
    return [
      ...new Set(
        assignments.flatMap((assignment) =>
          assignment.role.permissions.map((item) => item.permission.code as PermissionCode),
        ),
      ),
    ];
  }

  toRoleSummary(role: {
    id: string;
    name: string;
    description: string;
    permissions: Array<{ permission: { code: string } }>;
  }): RoleSummary {
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      permissions: role.permissions.map(
        (item) => item.permission.code as RoleSummary['permissions'][number],
      ),
      isCore: this.isCoreRole(role.name),
    };
  }

  toUserSummary(user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    birthDate: Date | null;
    incomeRange: UserSummary['incomeRange'];
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
    requiresPasswordChange: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    roles: Array<{
      role: {
        id: string;
        name: string;
        description: string;
        permissions: Array<{ permission: { code: string } }>;
      };
    }>;
  }): UserSummary {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      birthDate: user.birthDate?.toISOString() ?? null,
      incomeRange: user.incomeRange ?? null,
      status: user.status,
      requiresPasswordChange: user.requiresPasswordChange,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      roles: user.roles.map((assignment) => this.toRoleSummary(assignment.role)),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  private async ensurePermissionsExist(permissionIds: string[]) {
    const existingPermissions = await this.prisma.permission.findMany({
      where: {
        id: {
          in: permissionIds,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingPermissions.length !== permissionIds.length) {
      throw new NotFoundException('Uma ou mais permissões informadas não existem.');
    }
  }

  private isCoreRole(name: string) {
    return ROLE_DEFINITIONS.some((role) => role.name === name);
  }
}
