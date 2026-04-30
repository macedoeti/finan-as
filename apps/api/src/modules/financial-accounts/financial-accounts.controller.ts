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
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import type { AuthenticatedRequestUser } from '../../shared/types/authenticated-request-user';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { CreateFinancialAccountDto } from './dto/create-financial-account.dto';
import { UpdateFinancialAccountDto } from './dto/update-financial-account.dto';
import { FinancialAccountsService } from './financial-accounts.service';

@ApiTags('Financial Accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('financial-accounts')
export class FinancialAccountsController {
  constructor(private readonly financialAccountsService: FinancialAccountsService) {}

  @Get()
  @Permissions('account:read')
  findAll(@CurrentUser() user: AuthenticatedRequestUser, @Query() query: PaginationQueryDto) {
    return this.financialAccountsService.findAll(user.sub, query);
  }

  @Get(':id')
  @Permissions('account:read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.financialAccountsService.findOne(id, user.sub);
  }

  @Post()
  @Permissions('account:manage')
  create(
    @Body() dto: CreateFinancialAccountDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialAccountsService.create(dto, user.sub, req);
  }

  @Patch(':id')
  @Permissions('account:manage')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFinancialAccountDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialAccountsService.update(id, dto, user.sub, req);
  }

  @Delete(':id')
  @Permissions('account:manage')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialAccountsService.remove(id, user.sub, req);
  }
}
