import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { trimString } from '../../../shared/transformers/string.transformers';

export class CreatePermissionDto {
  @ApiProperty({
    description: 'Código interno da permissão, como relatorio:exportar',
  })
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  @Matches(/^[a-z0-9-]+:[a-z0-9-]+$/i, {
    message: 'Use o formato area:acao, como relatorio:exportar.',
  })
  code!: string;

  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MinLength(8)
  @MaxLength(180)
  description!: string;
}
