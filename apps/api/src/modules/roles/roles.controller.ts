import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesService } from './roles.service';

@ApiTags('Roles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Permissions('role:manage')
  async findAll() {
    const roles = await this.rolesService.findAll();

    return roles.map((role: (typeof roles)[number]) => this.rolesService.toRoleSummary(role));
  }

  @Get('assignable')
  @Permissions('access-request:manage')
  async findAssignable() {
    const roles = await this.rolesService.findAll();

    return roles
      .filter((role: (typeof roles)[number]) => role.name !== 'Super Admin')
      .map((role: (typeof roles)[number]) => this.rolesService.toRoleSummary(role));
  }

  @Get(':id')
  @Permissions('role:manage')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @Permissions('role:manage')
  create(
    @Body() dto: CreateRoleDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.rolesService.create(dto, user.sub, req);
  }

  @Patch(':id')
  @Permissions('role:manage')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.rolesService.update(id, dto, user.sub, req);
  }

  @Delete(':id')
  @Permissions('role:manage')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.rolesService.remove(id, user.sub, req);
  }
}
