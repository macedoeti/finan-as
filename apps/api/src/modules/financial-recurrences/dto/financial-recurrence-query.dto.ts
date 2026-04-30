import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { FinancialEntryDirection } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../shared/dto/pagination-query.dto';

export class FinancialRecurrenceQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: FinancialEntryDirection })
  @IsOptional()
  @IsEnum(FinancialEntryDirection)
  direction?: FinancialEntryDirection;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean;
}
