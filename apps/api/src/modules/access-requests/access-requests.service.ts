import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccessRequestStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import type { Request } from 'express';
import type { AccessRequestSummary } from '@acme/types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MailService } from '../mail/mail.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';
import { ApproveAccessRequestDto } from './dto/approve-access-request.dto';
import { CreateAccessRequestDto } from './dto/create-access-request.dto';
import { AccessRequestQueryDto } from './dto/access-request-query.dto';

@Injectable()
export class AccessRequestsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly mailService: MailService,
  ) {}

  async create(dto: CreateAccessRequestDto, req: Request) {
    const pendingRequest = await this.prisma.accessRequest.findFirst({
      where: {
        cpf: dto.cpf,
        status: AccessRequestStatus.PENDING,
      },
    });

    if (pendingRequest) {
      throw new ConflictException(
        'Já existe uma solicitação em análise para este CPF. Assim que possível, entraremos em contato.',
      );
    }

    const created = await this.prisma.accessRequest.create({
      data: {
        name: dto.name,
        phone: dto.phone,
        cpf: dto.cpf,
        birthDate: new Date(dto.birthDate),
        incomeRange: dto.incomeRange,
        howDidKnow: dto.howDidKnow,
      },
      include: {
        reviewedBy: true,
      },
    });

    await this.auditLogsService.create({
      action: 'access-request.create',
      entity: 'access_requests',
      entityId: created.id,
      newValues: this.toSummary(created) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(created);
  }

  async findAll(query: AccessRequestQueryDto) {
    const where: Prisma.AccessRequestWhereInput = {
      status: query.status,
      OR: query.search
        ? [
            { name: { contains: query.search, mode: 'insensitive' } },
            { phone: { contains: query.search, mode: 'insensitive' } },
            { cpf: { contains: query.search.replace(/\D/g, '') } },
            { howDidKnow: { contains: query.search, mode: 'insensitive' } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.accessRequest.findMany({
        where,
        include: {
          reviewedBy: true,
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.accessRequest.count({ where }),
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

  async approve(
    id: string,
    dto: ApproveAccessRequestDto,
    reviewerUserId: string,
    req: Request,
  ) {
    const existing = await this.prisma.accessRequest.findUnique({
      where: { id },
      include: {
        reviewedBy: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Solicitação de acesso não encontrada.');
    }

    if (existing.status !== AccessRequestStatus.PENDING) {
      throw new ConflictException('Essa solicitação já foi analisada.');
    }

    const normalizedEmail = dto.email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new ConflictException('Já existe um usuário com este e-mail.');
    }

    const roleIds = [...new Set(dto.roleIds)];
    await this.ensureRolesExist(roleIds);
    if (!this.mailService.isConfigured()) {
      throw new ServiceUnavailableException(
        'O envio de e-mail ainda não está configurado. Complete os dados de SMTP para liberar acessos com segurança.',
      );
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);

    const updated = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: existing.name,
          email: normalizedEmail,
          phone: existing.phone,
          birthDate: existing.birthDate,
          incomeRange: existing.incomeRange,
          passwordHash,
          requiresPasswordChange: true,
          status: 'ACTIVE',
          roles: {
            createMany: {
              data: roleIds.map((roleId) => ({ roleId })),
            },
          },
        },
      });

      const approvedRequest = await tx.accessRequest.update({
        where: { id },
        data: {
          status: AccessRequestStatus.APPROVED,
          reviewedByUserId: reviewerUserId,
          reviewedAt: new Date(),
        },
        include: {
          reviewedBy: true,
        },
      });

      return {
        approvedRequest,
        createdUser,
      };
    });

    try {
      await this.mailService.sendFirstAccessEmail({
        to: updated.createdUser.email,
        customerName: updated.createdUser.name,
        temporaryPassword,
        loginUrl: `${this.configService.getOrThrow<string>('APP_URL')}/login`,
      });
    } catch {
      await this.rollbackApproval(updated.approvedRequest.id, updated.createdUser.id);
      throw new ServiceUnavailableException(
        'Não conseguimos enviar o e-mail de acesso agora. Nenhum acesso foi liberado ainda. Tente novamente em instantes.',
      );
    }

    await this.auditLogsService.create({
      userId: reviewerUserId,
      action: 'access-request.approved',
      entity: 'access_requests',
      entityId: updated.approvedRequest.id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: {
        ...this.toSummary(updated.approvedRequest),
        userId: updated.createdUser.id,
        userEmail: updated.createdUser.email,
      } as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return {
      request: this.toSummary(updated.approvedRequest),
      userId: updated.createdUser.id,
      userEmail: updated.createdUser.email,
    };
  }

  async reject(id: string, reviewerUserId: string, req: Request) {
    return this.review(id, AccessRequestStatus.REJECTED, reviewerUserId, req);
  }

  private async review(
    id: string,
    status: 'APPROVED' | 'REJECTED',
    reviewerUserId: string,
    req: Request,
  ) {
    const existing = await this.prisma.accessRequest.findUnique({
      where: { id },
      include: {
        reviewedBy: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Solicitação de acesso não encontrada.');
    }

    if (existing.status !== AccessRequestStatus.PENDING) {
      throw new ConflictException('Essa solicitação já foi analisada.');
    }

    const updated = await this.prisma.accessRequest.update({
      where: { id },
      data: {
        status,
        reviewedByUserId: reviewerUserId,
        reviewedAt: new Date(),
      },
      include: {
        reviewedBy: true,
      },
    });

    await this.auditLogsService.create({
      userId: reviewerUserId,
      action: `access-request.${status.toLowerCase()}`,
      entity: 'access_requests',
      entityId: updated.id,
      oldValues: this.toSummary(existing) as unknown as Prisma.InputJsonValue,
      newValues: this.toSummary(updated) as unknown as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return this.toSummary(updated);
  }

  private async ensureRolesExist(roleIds: string[]) {
    const total = await this.prisma.role.count({
      where: {
        id: {
          in: roleIds,
        },
      },
    });

    if (total !== roleIds.length) {
      throw new NotFoundException('Selecione um perfil de acesso válido.');
    }
  }

  private generateTemporaryPassword() {
    const base = randomBytes(6).toString('base64url').slice(0, 8);

    return `Nucon!${base}`;
  }

  private async rollbackApproval(accessRequestId: string, userId: string) {
    await this.prisma.$transaction([
      this.prisma.user.delete({ where: { id: userId } }),
      this.prisma.accessRequest.update({
        where: { id: accessRequestId },
        data: {
          status: AccessRequestStatus.PENDING,
          reviewedByUserId: null,
          reviewedAt: null,
        },
      }),
    ]);
  }

  private toSummary(request: {
    id: string;
    name: string;
    phone: string;
    cpf: string;
    birthDate: Date | null;
    incomeRange: AccessRequestSummary['incomeRange'];
    howDidKnow: string;
    status: AccessRequestStatus;
    reviewedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    reviewedBy: { name: string } | null;
  }): AccessRequestSummary {
    return {
      id: request.id,
      name: request.name,
      phone: request.phone,
      cpf: request.cpf,
      birthDate: request.birthDate?.toISOString() ?? null,
      incomeRange: request.incomeRange ?? null,
      howDidKnow: request.howDidKnow,
      status: request.status,
      reviewedAt: request.reviewedAt?.toISOString() ?? null,
      reviewerName: request.reviewedBy?.name ?? null,
      createdAt: request.createdAt.toISOString(),
      updatedAt: request.updatedAt.toISOString(),
    };
  }
}
