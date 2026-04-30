import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IncomeRange } from '@prisma/client';
import { IsDateString, IsEnum, IsNotEmpty, IsString, Length, Matches } from 'class-validator';
import { trimString } from '../../../shared/transformers/string.transformers';

export class CreateAccessRequestDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : '',
  )
  @Matches(/^\d{11}$/)
  cpf!: string;

  @ApiProperty()
  @IsDateString()
  birthDate!: string;

  @ApiProperty({ enum: IncomeRange })
  @IsEnum(IncomeRange)
  incomeRange!: IncomeRange;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @Length(2, 120)
  howDidKnow!: string;
}
