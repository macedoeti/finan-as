import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import type { AuthenticatedRequestUser } from '../../shared/types/authenticated-request-user';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { CreateFinancialRecurrenceDto } from './dto/create-financial-recurrence.dto';
import { UpdateFinancialRecurrenceDto } from './dto/update-financial-recurrence.dto';
import { FinancialRecurrenceQueryDto } from './dto/financial-recurrence-query.dto';
import { FinancialRecurrencesService } from './financial-recurrences.service';

@ApiTags('Financial Recurrences')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('financial-recurrences')
export class FinancialRecurrencesController {
  constructor(private readonly financialRecurrencesService: FinancialRecurrencesService) {}

  @Get()
  @Permissions('recurrence:read')
  findAll(@CurrentUser() user: AuthenticatedRequestUser, @Query() query: FinancialRecurrenceQueryDto) {
    return this.financialRecurrencesService.findAll(user.sub, query);
  }

  @Post()
  @Permissions('recurrence:manage')
  create(
    @Body() dto: CreateFinancialRecurrenceDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialRecurrencesService.create(dto, user.sub, req);
  }

  @Patch(':id')
  @Permissions('recurrence:manage')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFinancialRecurrenceDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialRecurrencesService.update(id, dto, user.sub, req);
  }

  @Delete(':id')
  @Permissions('recurrence:manage')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialRecurrencesService.remove(id, user.sub, req);
  }
}
