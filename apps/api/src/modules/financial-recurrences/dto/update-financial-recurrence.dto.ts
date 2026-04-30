import { PartialType } from '@nestjs/swagger';
import { CreateFinancialRecurrenceDto } from './create-financial-recurrence.dto';

export class UpdateFinancialRecurrenceDto extends PartialType(CreateFinancialRecurrenceDto) {}
