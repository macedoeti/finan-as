import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { FamilyRelationship } from '@prisma/client';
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
  Max,
  Min,
} from 'class-validator';
import { trimOptionalString, trimString } from '../../../shared/transformers/string.transformers';

export class CreateFamilyMemberDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ enum: FamilyRelationship })
  @IsEnum(FamilyRelationship)
  relationship!: FamilyRelationship;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @ApiPropertyOptional({ default: true })
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  isDependent?: boolean;

  @ApiPropertyOptional({ default: true })
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  livesWithUser?: boolean;

  @ApiPropertyOptional({ default: false })
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  paysPension?: boolean;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === undefined ? undefined : Number(value)))
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pensionAmount?: number;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === undefined ? undefined : Number(value)))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31)
  pensionDay?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  pensionAccountId?: string;

  @ApiPropertyOptional({ default: false })
  @Transform(({ value }: { value: unknown }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  autoCreatePensionExpense?: boolean;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === undefined ? undefined : Number(value)))
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  estimatedMonthlyCost?: number;

  @ApiPropertyOptional()
  @Transform(({ value }: { value: unknown }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  notes?: string;
}
