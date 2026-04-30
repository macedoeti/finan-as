import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail } from 'class-validator';
import { trimLowercaseString } from '../../../shared/transformers/string.transformers';

export class TestEmailDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimLowercaseString(value))
  @IsEmail()
  email!: string;
}
