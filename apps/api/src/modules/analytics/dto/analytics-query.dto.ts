import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class AnalyticsQueryDto {
  @ApiPropertyOptional({ enum: [3, 6, 12], default: 6 })
  @Transform(({ value }: { value: unknown }) => Number(value ?? 6))
  @IsOptional()
  @IsInt()
  @IsIn([3, 6, 12])
  months = 6;

  @ApiPropertyOptional({ example: 2026 })
  @Transform(({ value }: { value: unknown }) =>
    value === undefined || value === null || value === '' ? undefined : Number(value),
  )
  @IsOptional()
  @IsInt()
  @Min(2000)
  year?: number;
}
