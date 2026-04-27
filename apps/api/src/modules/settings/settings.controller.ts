import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  @Get('basic')
  getBasicSettings() {
    return {
      appName: 'Gestao Hub',
      supportEmail: 'suporte@example.com',
      locale: 'pt-BR',
      timezone: 'America/Sao_Paulo',
    };
  }
}
