import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsJWT } from 'class-validator';
import { trimString } from '../../../shared/transformers/string.transformers';

export class RefreshTokenDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsJWT()
  refreshToken!: string;
}
