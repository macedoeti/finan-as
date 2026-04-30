import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  FinancialEntryDirection,
  FinancialEntryStatus,
  RecurrenceEndMode,
  RecurrenceIntervalUnit,
} from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { trimOptionalString, trimString } from '../../../shared/transformers/string.transformers';

export class CreateFinancialRecurrenceDto {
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
  startDate!: string;

  @ApiPropertyOptional({ default: 1 })
  @Transform(({ value }: { value: unknown }) => Number(value ?? 1))
  @IsOptional()
  @IsInt()
  @Min(1)
  intervalValue?: number;

  @ApiProperty({ enum: RecurrenceIntervalUnit })
  @IsEnum(RecurrenceIntervalUnit)
  intervalUnit!: RecurrenceIntervalUnit;

  @ApiPropertyOptional({ enum: RecurrenceEndMode, default: RecurrenceEndMode.NEVER })
  @IsOptional()
  @IsEnum(RecurrenceEndMode)
  endMode?: RecurrenceEndMode;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === undefined ? undefined : Number(value)))
  @IsOptional()
  @IsInt()
  @Min(1)
  occurrenceLimit?: number;

  @ApiPropertyOptional({ enum: FinancialEntryStatus, default: FinancialEntryStatus.PLANNED })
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

  @ApiPropertyOptional({ default: true })
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
