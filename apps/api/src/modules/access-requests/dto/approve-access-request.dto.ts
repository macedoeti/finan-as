import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsUUID,
} from 'class-validator';
import {
  trimLowercaseString,
} from '../../../shared/transformers/string.transformers';

export class ApproveAccessRequestDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimLowercaseString(value))
  @IsEmail()
  email!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  roleIds!: string[];
}
