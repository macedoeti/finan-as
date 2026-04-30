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
import { CreateFinancialEntryDto } from './dto/create-financial-entry.dto';
import { FinancialEntryQueryDto } from './dto/financial-entry-query.dto';
import { UpdateFinancialEntryDto } from './dto/update-financial-entry.dto';
import { FinancialEntriesService } from './financial-entries.service';

@ApiTags('Financial Entries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('financial-entries')
export class FinancialEntriesController {
  constructor(private readonly financialEntriesService: FinancialEntriesService) {}

  @Get()
  @Permissions('entry:read')
  findAll(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Query() query: FinancialEntryQueryDto,
  ) {
    return this.financialEntriesService.findAll(user.sub, query);
  }

  @Get(':id')
  @Permissions('entry:read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.financialEntriesService.findOne(id, user.sub);
  }

  @Post()
  @Permissions('entry:create')
  create(
    @Body() dto: CreateFinancialEntryDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialEntriesService.create(dto, user.sub, req);
  }

  @Patch(':id')
  @Permissions('entry:update')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFinancialEntryDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialEntriesService.update(id, dto, user.sub, req);
  }

  @Delete(':id')
  @Permissions('entry:delete')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialEntriesService.remove(id, user.sub, req);
  }
}
