import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { MailService } from '../mail/mail.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { getRequestMetadata } from '../../shared/utils/request-metadata';

@Injectable()
export class SettingsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  getBasicSettings() {
    return {
      appName: 'nucon',
      supportEmail: 'suporte@nucon.app',
      locale: 'pt-BR',
      timezone: 'America/Sao_Paulo',
      emailDelivery: this.mailService.getConfigurationStatus(),
    };
  }

  async sendTestEmail(userId: string, userName: string, email: string, req: Request) {
    if (!this.mailService.isConfigured()) {
      throw new ServiceUnavailableException(
        'O canal de e-mail ainda não está configurado. Preencha os dados SMTP antes de fazer o teste.',
      );
    }

    await this.mailService.sendConfigurationTestEmail({
      to: email,
      requestedByName: userName,
    });

    await this.auditLogsService.create({
      userId,
      action: 'settings.email.test',
      entity: 'settings',
      newValues: {
        destinationEmail: email,
        smtpHost: this.configService.get<string>('SMTP_HOST'),
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: getRequestMetadata(req),
    });

    return {
      success: true,
      message: `Enviamos um e-mail de teste para ${email}.`,
    };
  }
}
