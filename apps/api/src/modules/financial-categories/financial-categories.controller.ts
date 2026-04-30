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
import { CreateFinancialCategoryDto } from './dto/create-financial-category.dto';
import { FinancialCategoryQueryDto } from './dto/financial-category-query.dto';
import { UpdateFinancialCategoryDto } from './dto/update-financial-category.dto';
import { FinancialCategoriesService } from './financial-categories.service';

@ApiTags('Financial Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('financial-categories')
export class FinancialCategoriesController {
  constructor(private readonly financialCategoriesService: FinancialCategoriesService) {}

  @Get()
  @Permissions('category:read')
  findAll(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Query() query: FinancialCategoryQueryDto,
  ) {
    return this.financialCategoriesService.findAll(user.sub, query);
  }

  @Get(':id')
  @Permissions('category:read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
  ) {
    return this.financialCategoriesService.findOne(id, user.sub);
  }

  @Post()
  @Permissions('category:manage')
  create(
    @Body() dto: CreateFinancialCategoryDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialCategoriesService.create(dto, user.sub, req);
  }

  @Patch(':id')
  @Permissions('category:manage')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFinancialCategoryDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialCategoriesService.update(id, dto, user.sub, req);
  }

  @Delete(':id')
  @Permissions('category:manage')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.financialCategoriesService.remove(id, user.sub, req);
  }
}
