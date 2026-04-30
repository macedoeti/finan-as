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
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { UpdateFamilyMemberDto } from './dto/update-family-member.dto';
import { FamilyMembersService } from './family-members.service';

@ApiTags('Family Members')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('family-members')
export class FamilyMembersController {
  constructor(private readonly familyMembersService: FamilyMembersService) {}

  @Get()
  @Permissions('family:read')
  findAll(@CurrentUser() user: AuthenticatedRequestUser, @Query() query: PaginationQueryDto) {
    return this.familyMembersService.findAll(user.sub, query);
  }

  @Post()
  @Permissions('family:manage')
  create(
    @Body() dto: CreateFamilyMemberDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.familyMembersService.create(dto, user.sub, req);
  }

  @Patch(':id')
  @Permissions('family:manage')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFamilyMemberDto,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.familyMembersService.update(id, dto, user.sub, req);
  }

  @Delete(':id')
  @Permissions('family:manage')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedRequestUser,
    @Req() req: Request,
  ) {
    return this.familyMembersService.remove(id, user.sub, req);
  }
}
