import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { FinancialEntryDirection, FinancialEntryStatus } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  trimOptionalString,
  trimString,
} from '../../../shared/transformers/string.transformers';
import { CreateFinancialRecurrenceDto } from '../../financial-recurrences/dto/create-financial-recurrence.dto';

export class CreateFinancialEntryDto {
  @ApiProperty({ enum: FinancialEntryDirection })
  @IsEnum(FinancialEntryDirection)
  direction!: FinancialEntryDirection;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => Number(value))
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number;

  @ApiProperty()
  @IsDateString()
  transactionDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  competencyDate?: string;

  @ApiPropertyOptional({ enum: FinancialEntryStatus, default: FinancialEntryStatus.REALIZED })
  @IsOptional()
  @IsEnum(FinancialEntryStatus)
  status?: FinancialEntryStatus;

  @ApiProperty()
  @IsUUID('4')
  accountId!: string;

  @ApiProperty()
  @IsUUID('4')
  categoryId!: string;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ default: false })
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  createRecurrence?: boolean;

  @ApiPropertyOptional({ type: CreateFinancialRecurrenceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateFinancialRecurrenceDto)
  recurrence?: CreateFinancialRecurrenceDto;
}
