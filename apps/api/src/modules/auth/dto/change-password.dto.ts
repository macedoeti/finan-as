import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MinLength } from 'class-validator';
import { trimString } from '../../../shared/transformers/string.transformers';

export class ChangePasswordDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(8)
  currentPassword!: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(8)
  newPassword!: string;
}
