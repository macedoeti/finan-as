import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { trimString } from '../../../shared/transformers/string.transformers';

export class CreateRoleDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  name!: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(8)
  @MaxLength(180)
  description!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  permissionIds!: string[];
}
