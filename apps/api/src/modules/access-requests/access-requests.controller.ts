import {
  Body,
  Controller,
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
import { ApproveAccessRequestDto } from './dto/approve-access-request.dto';
import { CreateAccessRequestDto } from './dto/create-access-request.dto';
import { AccessRequestQueryDto } from './dto/access-request-query.dto';
import { AccessRequestsService } from './access-requests.service';

@ApiTags('Access Requests')
@Controller('access-requests')
export class AccessRequestsController {
  constructor(private readonly accessRequestsService: AccessRequestsService) {}

  @Post('public')
  create(@Body() dto: CreateAccessRequestDto, @Req() req: Request) {
    return this.accessRequestsService.create(dto, req);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get()
  @Permissions('access-request:manage')
  findAll(@Query() query: AccessRequestQueryDto) {
    return this.accessRequestsService.findAll(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id/approve')
  @Permissions('access-request:manage')
  approve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ApproveAccessRequestDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.accessRequestsService.approve(id, dto, user.sub, req);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id/reject')
  @Permissions('access-request:manage')
  reject(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.accessRequestsService.reject(id, user.sub, req);
  }
}
