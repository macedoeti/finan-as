import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

interface FirstAccessMailPayload {
  to: string;
  customerName: string;
  temporaryPassword: string;
  loginUrl: string;
}

interface TestMailPayload {
  to: string;
  requestedByName: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {}

  isConfigured() {
    return Boolean(
      this.configService.get<string>('SMTP_HOST') &&
        this.configService.get<string>('SMTP_USER') &&
        this.configService.get<string>('SMTP_PASSWORD') &&
        this.configService.get<string>('SMTP_FROM_EMAIL'),
    );
  }

  async sendFirstAccessEmail(payload: FirstAccessMailPayload) {
    const transporter = this.getTransporter();
    const fromEmail = this.configService.get<string>('SMTP_FROM_EMAIL');
    const fromName = this.configService.get<string>('SMTP_FROM_NAME') ?? 'nucon';
    const replyTo = this.configService.get<string>('SMTP_REPLY_TO');

    if (!fromEmail) {
      throw new Error('SMTP_FROM_EMAIL não configurado.');
    }

    const html = `
      <div style="font-family: Arial, sans-serif; background: #f4f8f5; padding: 32px; color: #0f172a;">
        <div style="max-width: 640px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 18px 60px rgba(15, 23, 42, 0.10);">
          <div style="background: linear-gradient(135deg, #0f172a 0%, #16325f 55%, #127b4a 100%); color: #ffffff; padding: 32px;">
            <p style="margin: 0; font-size: 12px; letter-spacing: 0.35em; text-transform: uppercase; opacity: 0.8;">nucon</p>
            <h1 style="margin: 16px 0 8px; font-size: 34px; line-height: 1.15;">No controle sem controle!</h1>
            <p style="margin: 0; font-size: 15px; line-height: 1.7; opacity: 0.9;">
              Seu acesso foi aprovado. Agora começa uma fase de mais clareza, organização e tranquilidade financeira.
            </p>
          </div>

          <div style="padding: 32px;">
            <p style="margin: 0 0 16px; font-size: 16px;">Olá, <strong>${payload.customerName}</strong>.</p>
            <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.8; color: #475569;">
              Sua solicitação de primeiro acesso foi aprovada e já deixamos tudo pronto para sua chegada ao nucon.
            </p>

            <div style="margin: 24px 0; border: 1px solid #dbe4ea; background: #f8fafc; border-radius: 18px; padding: 20px;">
              <p style="margin: 0 0 8px; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.18em;">Senha provisória do primeiro acesso</p>
              <p style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: 0.08em; color: #0f172a;">${payload.temporaryPassword}</p>
            </div>

            <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.8; color: #64748b;">
              No seu primeiro acesso, vamos pedir que você escolha uma nova senha definitiva. Assim sua experiência começa com ainda mais segurança.
            </p>

            <a href="${payload.loginUrl}" style="display: inline-block; padding: 14px 24px; border-radius: 16px; background: #127b4a; color: #ffffff; text-decoration: none; font-weight: 700;">
              Entrar no nucon
            </a>

            <div style="margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
              <p style="margin: 0; font-size: 13px; line-height: 1.8; color: #64748b;">
                Se você não reconhece este e-mail, pode ignorar esta mensagem com tranquilidade.
              </p>
            </div>
          </div>
        </div>
      </div>
    `;

    const text = [
      `Olá, ${payload.customerName}.`,
      '',
      'Sua solicitação de primeiro acesso ao nucon foi aprovada.',
      `Senha provisória: ${payload.temporaryPassword}`,
      `Acesse: ${payload.loginUrl}`,
      '',
      'No primeiro acesso, vamos pedir que você escolha uma nova senha definitiva.',
    ].join('\n');

    await transporter.sendMail({
      from: `${fromName} <${fromEmail}>`,
      to: payload.to,
      replyTo,
      subject: 'Seu acesso ao nucon foi liberado',
      html,
      text,
    });

    this.logger.log(`E-mail de primeiro acesso enviado para ${payload.to}.`);
  }

  async sendConfigurationTestEmail(payload: TestMailPayload) {
    const transporter = this.getTransporter();
    const fromEmail = this.configService.get<string>('SMTP_FROM_EMAIL');
    const fromName = this.configService.get<string>('SMTP_FROM_NAME') ?? 'nucon';
    const replyTo = this.configService.get<string>('SMTP_REPLY_TO');

    if (!fromEmail) {
      throw new Error('SMTP_FROM_EMAIL não configurado.');
    }

    await transporter.sendMail({
      from: `${fromName} <${fromEmail}>`,
      to: payload.to,
      replyTo,
      subject: 'Teste de envio do nucon',
      html: `
        <div style="font-family: Arial, sans-serif; background: #f4f8f5; padding: 32px; color: #0f172a;">
          <div style="max-width: 640px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 18px 60px rgba(15, 23, 42, 0.10);">
            <div style="background: linear-gradient(135deg, #0f172a 0%, #16325f 55%, #127b4a 100%); color: #ffffff; padding: 32px;">
              <p style="margin: 0; font-size: 12px; letter-spacing: 0.35em; text-transform: uppercase; opacity: 0.8;">nucon</p>
              <h1 style="margin: 16px 0 8px; font-size: 30px;">Teste de envio aprovado</h1>
              <p style="margin: 0; font-size: 15px; line-height: 1.7; opacity: 0.9;">
                Seu canal de e-mail do nucon está funcionando.
              </p>
            </div>
            <div style="padding: 32px;">
              <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.8; color: #475569;">
                Este e-mail foi disparado por <strong>${payload.requestedByName}</strong> para validar a configuração de entrega do sistema.
              </p>
              <p style="margin: 0; font-size: 14px; line-height: 1.8; color: #64748b;">
                Se esta mensagem chegou certinho, você já pode usar o fluxo de aprovação com senha provisória enviada por e-mail.
              </p>
            </div>
          </div>
        </div>
      `,
      text: [
        'Teste de envio do nucon',
        '',
        `Solicitado por: ${payload.requestedByName}`,
        'A entrega de e-mail está funcionando normalmente.',
      ].join('\n'),
    });
  }

  getConfigurationStatus() {
    const fromEmail = this.configService.get<string>('SMTP_FROM_EMAIL') ?? null;
    const fromName = this.configService.get<string>('SMTP_FROM_NAME') ?? 'nucon';
    const host = this.configService.get<string>('SMTP_HOST') ?? null;

    return {
      configured: this.isConfigured(),
      fromEmail,
      fromName,
      hostLabel: host,
    };
  }

  private getTransporter() {
    if (this.transporter) {
      return this.transporter;
    }

    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT') ?? 587;
    const secure = this.configService.get<boolean>('SMTP_SECURE') ?? false;
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASSWORD');

    if (!host || !user || !pass) {
      throw new Error('Configuração de e-mail incompleta.');
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
    });

    return this.transporter;
  }
}
