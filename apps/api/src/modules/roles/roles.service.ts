import { Injectable } from '@nestjs/common';
import type { PermissionCode, RoleSummary, UserSummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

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
    };
  }

  toUserSummary(user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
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
      status: user.status,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      roles: user.roles.map((assignment) => this.toRoleSummary(assignment.role)),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
