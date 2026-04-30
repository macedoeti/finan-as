import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { RolesService } from '../roles/roles.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
} from './interfaces/token-payload.interface';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly rolesService: RolesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async login(dto: LoginDto, req: Request) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      await this.auditLogsService.create({
        action: 'auth.login.failed',
        entity: 'session',
        newValues: { email: normalizedEmail },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        metadata: getRequestMetadata(req),
      });
      throw new UnauthorizedException('Credenciais invalidas');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      await this.auditLogsService.create({
        userId: user.id,
        action: 'auth.login.failed',
        entity: 'session',
        newValues: { email: normalizedEmail },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        metadata: getRequestMetadata(req),
      });
      throw new UnauthorizedException('Credenciais invalidas');
    }

    if (user.status !== 'ACTIVE') {
      await this.auditLogsService.create({
        userId: user.id,
        action: 'auth.login.blocked',
        entity: 'session',
        newValues: { email: normalizedEmail, status: user.status },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        metadata: getRequestMetadata(req),
      });
      throw new ForbiddenException('Usuario inativo');
    }

    const permissions = this.rolesService.extractPermissionCodes(user.roles);
    const session = await this.issueSession(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        permissions,
      },
      req,
    );

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditLogsService.create({
      userId: user.id,
      action: 'auth.login',
      entity: 'session',
      entityId: session.sessionId,
      newValues: { email: user.email },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return {
      ...session.tokens,
      user: this.rolesService.toUserSummary(user),
      permissions,
    };
  }

  async refresh(refreshToken: string, req: Request) {
    const payload = await this.verifyRefreshToken(refreshToken);
    const session = await this.prisma.session.findUnique({
      where: { id: payload.sessionId },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: {
                  include: {
                    permissions: {
                      include: {
                        permission: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Sessao invalida');
    }

    if (session.user.status !== 'ACTIVE') {
      throw new ForbiddenException('Usuario inativo');
    }

    const isValidToken = await bcrypt.compare(refreshToken, session.tokenHash);
    if (!isValidToken) {
      throw new UnauthorizedException('Refresh token invalido');
    }

    const permissions = this.rolesService.extractPermissionCodes(session.user.roles);
    const tokens = await this.rotateSession(
      session.id,
      {
        sub: session.user.id,
        email: session.user.email,
        name: session.user.name,
        permissions,
      },
      req,
    );

    await this.auditLogsService.create({
      userId: session.user.id,
      action: 'auth.refresh',
      entity: 'session',
      entityId: session.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return {
      ...tokens,
      user: this.rolesService.toUserSummary(session.user),
      permissions,
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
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

    return {
      user: this.rolesService.toUserSummary(user),
      permissions: this.rolesService.extractPermissionCodes(user.roles),
    };
  }

  async logout(userId: string, refreshToken: string, req: Request) {
    const payload = await this.verifyRefreshToken(refreshToken);
    const session = await this.prisma.session.findUnique({
      where: { id: payload.sessionId },
    });

    if (!session || session.userId !== userId) {
      throw new UnauthorizedException('Sessao nao encontrada');
    }

    const isValidToken = await bcrypt.compare(refreshToken, session.tokenHash);
    if (!isValidToken) {
      throw new UnauthorizedException('Refresh token invalido');
    }

    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    await this.auditLogsService.create({
      userId,
      action: 'auth.logout',
      entity: 'session',
      entityId: session.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return { success: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto, req: Request) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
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

    const matchesCurrentPassword = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!matchesCurrentPassword) {
      throw new UnauthorizedException('A senha atual não confere. Confira o e-mail recebido e tente novamente.');
    }

    const isSamePassword = await bcrypt.compare(dto.newPassword, user.passwordHash);
    if (isSamePassword) {
      throw new ConflictException('Escolha uma nova senha diferente da provisória para seguir com segurança.');
    }

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 12);

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        requiresPasswordChange: false,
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
      userId,
      action: 'auth.password.changed',
      entity: 'user',
      entityId: userId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return {
      success: true,
      user: this.rolesService.toUserSummary(updatedUser),
      permissions: this.rolesService.extractPermissionCodes(updatedUser.roles),
    };
  }

  private async issueSession(payload: AccessTokenPayload, req: Request) {
    const sessionId = randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      { sub: payload.sub, sessionId } satisfies RefreshTokenPayload,
      {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.getOrThrow<string>('JWT_REFRESH_EXPIRES_IN') as never,
      },
    );
    const accessToken = await this.jwtService.signAsync(payload);
    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);
    const expiresAt = this.resolveExpirationDate(
      this.configService.getOrThrow<string>('JWT_REFRESH_EXPIRES_IN'),
    );

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: payload.sub,
        tokenHash: refreshTokenHash,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        expiresAt,
      },
    });

    return {
      sessionId,
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: this.resolveExpirationInSeconds(
          this.configService.getOrThrow<string>('JWT_EXPIRES_IN'),
        ),
      },
    };
  }

  private async rotateSession(sessionId: string, payload: AccessTokenPayload, req: Request) {
    const refreshToken = await this.jwtService.signAsync(
      { sub: payload.sub, sessionId } satisfies RefreshTokenPayload,
      {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.getOrThrow<string>('JWT_REFRESH_EXPIRES_IN') as never,
      },
    );
    const accessToken = await this.jwtService.signAsync(payload);

    await this.prisma.session.update({
      where: { id: sessionId },
      data: {
        tokenHash: await bcrypt.hash(refreshToken, 12),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        expiresAt: this.resolveExpirationDate(
          this.configService.getOrThrow<string>('JWT_REFRESH_EXPIRES_IN'),
        ),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.resolveExpirationInSeconds(
        this.configService.getOrThrow<string>('JWT_EXPIRES_IN'),
      ),
    };
  }

  private async verifyRefreshToken(refreshToken: string) {
    try {
      return await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      this.logger.warn('Refresh token invalido recebido');
      throw new UnauthorizedException('Refresh token invalido');
    }
  }

  private resolveExpirationDate(value: string) {
    const now = new Date();
    return new Date(now.getTime() + this.resolveExpirationInSeconds(value) * 1000);
  }

  private resolveExpirationInSeconds(value: string) {
    const match = /^(\d+)([smhd])$/.exec(value.trim());
    if (!match) {
      throw new ConflictException(`Formato de expiracao invalido: ${value}`);
    }

    const multipliers = {
      s: 1,
      m: 60,
      h: 60 * 60,
      d: 24 * 60 * 60,
    } satisfies Record<string, number>;

    const amount = Number(match[1]);
    const unit = match[2] as keyof typeof multipliers;

    return amount * multipliers[unit];
  }
}
