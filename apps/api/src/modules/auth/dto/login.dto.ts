import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MinLength } from 'class-validator';
import {
  trimLowercaseString,
  trimString,
} from '../../../shared/transformers/string.transformers';

export class LoginDto {
  @ApiProperty({ example: 'admin@example.com' })
  @Transform(({ value }: { value: unknown }) => trimLowercaseString(value))
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Admin@12345' })
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(8)
  password!: string;
}
