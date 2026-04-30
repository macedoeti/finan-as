import { ApiPropertyOptional } from '@nestjs/swagger';
import { FinancialCategoryType } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

export class FinancialCategoryQueryDto {
  @ApiPropertyOptional({ enum: FinancialCategoryType })
  @IsOptional()
  @IsEnum(FinancialCategoryType)
  type?: FinancialCategoryType;
}
